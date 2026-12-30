import type { Client, Row as DatabaseRow } from "@libsql/client";
import type { RecordInput } from "@/lib/record-input";
import { dayRange } from "@/lib/time";
import type { BabyRecord, LatestRecords, RecordKind } from "./record-types";

type Row = {
  id: number;
  kind: RecordKind;
  started_at: number;
  ended_at: number | null;
  milk: "formula" | "expressed" | null;
  amount_ml: number | null;
  contents: "pee" | "poop" | "both" | null;
};

type Columns = Omit<Row, "id">;

/** 모든 함수는 `userId` 가 속한 가족의 기록만 다룬다. */
export type RecordRepository = {
  /** 그 가족의 아기가 아니거나 이미 지워졌으면 null */
  create(
    userId: number,
    babyId: number,
    input: RecordInput
  ): Promise<number | null>;
  /** 대상이 이미 삭제되어 고칠 것이 없으면 false */
  update(userId: number, id: number, input: RecordInput): Promise<boolean>;
  /** 이미 끝났거나 삭제되어 끝낼 것이 없으면 false */
  finish(userId: number, id: number, endedAt: number): Promise<boolean>;
  remove(userId: number, id: number): Promise<void>;
  /** 그날 시작한 기록과, 전날부터 이어진 수면 */
  listByDay(
    userId: number,
    babyId: number,
    dateKey: string
  ): Promise<BabyRecord[]>;
  listOngoing(userId: number, babyId: number): Promise<BabyRecord[]>;
  latest(userId: number, babyId: number): Promise<LatestRecords>;
  /** 기록이 없는 아기는 들어 있지 않다. */
  countByBaby(userId: number): Promise<Map<number, number>>;
};

const FAMILY_BABIES = `(
  SELECT b.id FROM babies b JOIN members m ON m.family_id = b.family_id
  WHERE m.user_id = :userId
)`;

function toColumns(input: RecordInput): Columns {
  return {
    kind: input.kind,
    started_at: input.startedAt,
    ended_at: input.kind === "diaper" ? null : input.endedAt,
    milk: input.kind === "bottle" ? input.milk : null,
    amount_ml: input.kind === "bottle" ? input.amountMl : null,
    contents: input.kind === "diaper" ? input.contents : null
  };
}

function required<T>(value: T | null, column: string, id: number): T {
  if (value === null) throw new Error(`records.${column} is null (id=${id})`);
  return value;
}

function toRecord(databaseRow: DatabaseRow): BabyRecord {
  const row = databaseRow as unknown as Row;
  const { id, started_at: startedAt, ended_at: endedAt } = row;
  switch (row.kind) {
    case "breast":
    case "sleep":
      return { id, kind: row.kind, startedAt, endedAt };
    case "bottle":
      return {
        id,
        kind: "bottle",
        startedAt,
        endedAt,
        milk: required(row.milk, "milk", id),
        amountMl: required(row.amount_ml, "amount_ml", id)
      };
    case "diaper":
      return {
        id,
        kind: "diaper",
        startedAt,
        contents: required(row.contents, "contents", id)
      };
  }
}

export function createRecordRepository(db: Client): RecordRepository {
  const latestOf = (kinds: string) => `
    SELECT * FROM records
    WHERE baby_id = :babyId AND baby_id IN ${FAMILY_BABIES} AND kind IN (${kinds})
    ORDER BY started_at DESC, id DESC LIMIT 1`;

  return {
    async create(userId, babyId, input) {
      const { rows } = await db.execute({
        sql: `INSERT INTO records
                (baby_id, kind, started_at, ended_at, milk, amount_ml, contents)
              SELECT :babyId, :kind, :started_at, :ended_at, :milk, :amount_ml, :contents
              WHERE :babyId IN ${FAMILY_BABIES}
              RETURNING id`,
        args: { ...toColumns(input), userId, babyId }
      });
      return rows[0] ? Number(rows[0].id) : null;
    },
    async update(userId, id, input) {
      const { rowsAffected } = await db.execute({
        sql: `UPDATE records
              SET kind = :kind, started_at = :started_at, ended_at = :ended_at,
                  milk = :milk, amount_ml = :amount_ml, contents = :contents
              WHERE id = :id AND baby_id IN ${FAMILY_BABIES}`,
        args: { ...toColumns(input), userId, id }
      });
      return rowsAffected === 1;
    },
    async finish(userId, id, endedAt) {
      const { rowsAffected } = await db.execute({
        sql: `UPDATE records SET ended_at = max(:endedAt, started_at)
              WHERE id = :id AND kind <> 'diaper' AND ended_at IS NULL
                AND baby_id IN ${FAMILY_BABIES}`,
        args: { userId, id, endedAt }
      });
      return rowsAffected === 1;
    },
    async remove(userId, id) {
      await db.execute({
        sql: `DELETE FROM records WHERE id = :id AND baby_id IN ${FAMILY_BABIES}`,
        args: { userId, id }
      });
    },
    async listByDay(userId, babyId, dateKey) {
      const { rows } = await db.execute({
        sql: `SELECT * FROM records
              WHERE baby_id = :babyId AND baby_id IN ${FAMILY_BABIES}
                AND started_at < :end
                AND (
                  started_at >= :start
                  OR (kind = 'sleep' AND (ended_at IS NULL OR ended_at > :start))
                )
              ORDER BY started_at DESC, id DESC`,
        args: { userId, babyId, ...dayRange(dateKey) }
      });
      return rows.map(toRecord);
    },
    async listOngoing(userId, babyId) {
      const { rows } = await db.execute({
        sql: `SELECT * FROM records
              WHERE baby_id = :babyId AND baby_id IN ${FAMILY_BABIES}
                AND kind <> 'diaper' AND ended_at IS NULL
              ORDER BY started_at DESC, id DESC`,
        args: { userId, babyId }
      });
      return rows.map(toRecord);
    },
    async latest(userId, babyId) {
      const args = { userId, babyId };
      const results = await db.batch(
        [
          { sql: latestOf("'breast', 'bottle'"), args },
          { sql: latestOf("'sleep'"), args },
          { sql: latestOf("'diaper'"), args }
        ],
        "read"
      );
      const [feeding, sleep, diaper] = results.map(({ rows }) =>
        rows[0] ? toRecord(rows[0]) : null
      );
      return {
        feeding: feeding ?? null,
        sleep: sleep ?? null,
        diaper: diaper ?? null
      };
    },
    async countByBaby(userId) {
      const { rows } = await db.execute({
        sql: `SELECT baby_id, count(*) AS total FROM records
              WHERE baby_id IN ${FAMILY_BABIES} GROUP BY baby_id`,
        args: { userId }
      });
      return new Map(
        rows.map((row) => [Number(row.baby_id), Number(row.total)])
      );
    }
  };
}
