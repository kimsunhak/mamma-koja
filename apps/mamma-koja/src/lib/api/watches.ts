import { randomInt } from "node:crypto";
import type { Pool } from "pg";
import { MINUTE_MS } from "@/lib/time";
import { WATCH_CODE_LENGTH } from "@/lib/watch-code";
import { inTransaction } from "./open-database";
import { createToken, hashToken } from "./token";
import type { ConnectWatchResult, Watch, WatchPairing } from "./watch-types";

const PAIRING_MS = 10 * MINUTE_MS;
/** 로그인 없이 만들 수 있어서, 많이 쌓아 두고 잘못 넣은 숫자가 맞기를 기다리지 못하게 한다. */
const MAX_WAITING_PAIRINGS = 20;

const FAILURE_WINDOW_MS = 10 * MINUTE_MS;
const MAX_FAILURES = 5;

export type WatchRepository = {
  /** 기다리는 워치가 너무 많으면 null */
  startPairing(now: number): Promise<WatchPairing | null>;
  connect(
    userId: number,
    code: string,
    now: number
  ): Promise<ConnectWatchResult>;
  /** 연결된 워치가 아니면 null */
  findUserId(token: string): Promise<number | null>;
  /** 연결한 순서 */
  list(userId: number): Promise<Watch[]>;
  /** 자기 워치가 아니거나 이미 끊었으면 아무 일도 하지 않는다. */
  disconnect(userId: number, watchId: number): Promise<void>;
};

function createCode(): string {
  return String(randomInt(10 ** WATCH_CODE_LENGTH)).padStart(
    WATCH_CODE_LENGTH,
    "0"
  );
}

export function createWatchRepository(db: Pool): WatchRepository {
  return {
    startPairing(now) {
      return inTransaction(db, async (transaction) => {
        // 동시에 부르면 개수 제한을 넘을 수 있어 하나씩 한다.
        await transaction.query(
          "LOCK TABLE watch_pairings IN SHARE ROW EXCLUSIVE MODE"
        );
        await transaction.query(
          "DELETE FROM watch_pairings WHERE expires_at <= $1",
          [now]
        );
        const { rows } = await transaction.query<{ code: string }>(
          "SELECT code FROM watch_pairings"
        );
        if (rows.length >= MAX_WAITING_PAIRINGS) return null;

        const used = new Set(rows.map((row) => row.code));
        let code = createCode();
        while (used.has(code)) code = createCode();
        const token = createToken();
        const expiresAt = now + PAIRING_MS;
        await transaction.query(
          `INSERT INTO watch_pairings (token_hash, code, expires_at)
           VALUES ($1, $2, $3)`,
          [hashToken(token), code, expiresAt]
        );
        return { code, token, expiresAt };
      });
    },
    connect(userId, code, now) {
      return inTransaction(db, async (transaction) => {
        // 동시에 여러 숫자를 보내 횟수 제한을 피하지 못하게 한 사람씩 한다.
        await transaction.query(
          "SELECT 1 FROM users WHERE id = $1 FOR UPDATE",
          [userId]
        );
        await transaction.query(
          "DELETE FROM watch_code_failures WHERE user_id = $1 AND failed_at <= $2",
          [userId, now - FAILURE_WINDOW_MS]
        );
        const failures = await transaction.query(
          "SELECT 1 FROM watch_code_failures WHERE user_id = $1",
          [userId]
        );
        if (failures.rows.length >= MAX_FAILURES) return "blocked";

        const { rowCount } = await transaction.query(
          `WITH paired AS (
             DELETE FROM watch_pairings
             WHERE code = $2 AND expires_at > $3 RETURNING token_hash
           )
           INSERT INTO watches (user_id, token_hash, connected_at)
           SELECT $1, token_hash, $3 FROM paired`,
          [userId, code, now]
        );
        if (rowCount === 1) return "connected";

        await transaction.query(
          "INSERT INTO watch_code_failures (user_id, failed_at) VALUES ($1, $2)",
          [userId, now]
        );
        return "wrong-code";
      });
    },
    async findUserId(token) {
      const { rows } = await db.query<{ userId: number }>(
        `SELECT user_id AS "userId" FROM watches WHERE token_hash = $1`,
        [hashToken(token)]
      );
      return rows[0]?.userId ?? null;
    },
    async list(userId) {
      const { rows } = await db.query<Watch>(
        `SELECT id, connected_at AS "connectedAt" FROM watches
         WHERE user_id = $1 ORDER BY id`,
        [userId]
      );
      return rows;
    },
    async disconnect(userId, watchId) {
      await db.query("DELETE FROM watches WHERE id = $1 AND user_id = $2", [
        watchId,
        userId
      ]);
    }
  };
}
