import type { Pool } from "pg";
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

export function createUserRepository(db: Pool): UserRepository {
  return {
    async isKnown(kakaoId) {
      const { rows } = await db.query(
        "SELECT 1 FROM users WHERE kakao_id = $1",
        [kakaoId]
      );
      return rows.length > 0;
    },
    async save({ kakaoId, nickname, email }) {
      const { rows } = await db.query<{ id: number }>(
        `INSERT INTO users (kakao_id, nickname, email) VALUES ($1, $2, $3)
         ON CONFLICT (kakao_id) DO UPDATE
         SET nickname = excluded.nickname, email = excluded.email
         RETURNING id`,
        [kakaoId, nickname, email]
      );
      return rows[0]!.id;
    },
    async startSession(userId, now) {
      const token = createToken();
      await db.query("DELETE FROM sessions WHERE expires_at <= $1", [now]);
      await db.query(
        `INSERT INTO sessions (token_hash, user_id, expires_at)
         VALUES ($1, $2, $3)`,
        [hashToken(token), userId, now + SESSION_MS]
      );
      return token;
    },
    async findBySession(token, now) {
      const { rows } = await db.query<Viewer>(
        `SELECT u.id, u.nickname, u.email, u.is_app_admin AS "isAppAdmin"
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > $2`,
        [hashToken(token), now]
      );
      return rows[0] ?? null;
    },
    async endSession(token) {
      await db.query("DELETE FROM sessions WHERE token_hash = $1", [
        hashToken(token)
      ]);
    }
  };
}
