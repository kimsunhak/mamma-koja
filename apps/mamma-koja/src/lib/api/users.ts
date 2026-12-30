import type { Client } from "@libsql/client";
import { DAY_MS } from "@/lib/time";
import { createToken, hashToken } from "./token";
import type { UserProfile, Viewer } from "./user-types";

/** 브라우저가 쿠키를 보관하는 가장 긴 기간과 같다. */
export const SESSION_MS = 400 * DAY_MS;

export type UserRepository = {
  isKnown(kakaoId: string): Promise<boolean>;
  /** 이미 있는 사람이면 닉네임과 이메일만 바꾸고 같은 번호를 돌려준다. */
  save(profile: UserProfile): Promise<number>;
  startSession(userId: number, now: number): Promise<string>;
  findBySession(token: string, now: number): Promise<Viewer | null>;
  endSession(token: string): Promise<void>;
};

export function createUserRepository(db: Client): UserRepository {
  return {
    async isKnown(kakaoId) {
      const { rows } = await db.execute({
        sql: "SELECT 1 FROM users WHERE kakao_id = ?",
        args: [kakaoId]
      });
      return rows.length > 0;
    },
    async save({ kakaoId, nickname, email }) {
      const { rows } = await db.execute({
        sql: `INSERT INTO users (kakao_id, nickname, email) VALUES (?, ?, ?)
              ON CONFLICT (kakao_id) DO UPDATE
              SET nickname = excluded.nickname, email = excluded.email
              RETURNING id`,
        args: [kakaoId, nickname, email]
      });
      return Number(rows[0]!.id);
    },
    async startSession(userId, now) {
      const token = createToken();
      await db.batch(
        [
          {
            sql: "DELETE FROM sessions WHERE expires_at <= ?",
            args: [now]
          },
          {
            sql: "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            args: [hashToken(token), userId, now + SESSION_MS]
          }
        ],
        "write"
      );
      return token;
    },
    async findBySession(token, now) {
      const { rows } = await db.execute({
        sql: `SELECT u.id, u.nickname, u.email, u.is_app_admin
              FROM sessions s JOIN users u ON u.id = s.user_id
              WHERE s.token_hash = ? AND s.expires_at > ?`,
        args: [hashToken(token), now]
      });
      const row = rows[0];
      if (!row) return null;
      return {
        id: Number(row.id),
        nickname: String(row.nickname),
        email: String(row.email),
        isAppAdmin: row.is_app_admin === 1
      };
    },
    async endSession(token) {
      await db.execute({
        sql: "DELETE FROM sessions WHERE token_hash = ?",
        args: [hashToken(token)]
      });
    }
  };
}
