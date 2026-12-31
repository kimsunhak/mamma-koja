import type { Pool } from "pg";
import type { RecordInput } from "@/lib/record-input";
import { dayRange } from "@/lib/time";
import type { BabyRecord, LatestRecords } from "./record-types";

type Row = {
  id: number;
  /** 유축수유와 분유수유는 `bottle` 이고 `milk` 로 나눈다. */
  kind: "breast" | "bottle" | "pumping" | "sleep" | "diaper";
  started_at: number;
  ended_at: number | null;
  milk: "formula" | "expressed" | null;
  amount_ml: number | null;
  contents: "pee" | "poop" | "both" | null;
};

/** 모든 함수는 `userId` 가 속한 가족의 기록만 다룬다. */
export type RecordRepository = {
  /** 그 가족의 아기가 아니거나 이미 지워졌으면 null */
  create(
    userId: number,
    babyId: number,
    input: RecordInput
  ): Promise<number | null>;
  /**
   * 응답을 받지 못해 다시 보낸 기록은 새로 만들지 않고 처음 번호를 돌려준다.
   * 아기, 종류, 시작 시각이 밀리초까지 같으면 다시 보낸 것으로 본다.
   */
  createOnce(
    userId: number,
    babyId: number,
    input: RecordInput
  ): Promise<number | null>;
  /** 대상이 이미 삭제되어 고칠 것이 없으면 false */
  update(userId: number, id: number, input: RecordInput): Promise<boolean>;
  /**
   * 이미 끝났거나 삭제되어 끝낼 것이 없으면 false.
   * `amountMl` 은 젖병 수유에서 실제로 먹은 양이다. 없으면 적어 둔 양을 그대로 둔다.
   */
  finish(
    userId: number,
    id: number,
    endedAt: number,
    amountMl?: number
  ): Promise<boolean>;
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

/** `$1` 은 보는 사람이다. */
const FAMILY_BABIES = `(
  SELECT b.id FROM babies b JOIN members m ON m.family_id = b.family_id
  WHERE m.user_id = $1
)`;

/** 한순간의 일이라 끝난 시각이 없는 기록 */
const KINDS_WITHOUT_END = "'pumping', 'diaper'";

/** `kind, started_at, ended_at, milk, amount_ml, contents` 순서 */
function toColumns(input: RecordInput) {
  const milk =
    input.kind === "expressed" || input.kind === "formula" ? input.kind : null;
  return [
    milk ? "bottle" : input.kind,
    input.startedAt,
    "endedAt" in input ? input.endedAt : null,
    milk,
    "amountMl" in input ? input.amountMl : null,
    input.kind === "diaper" ? input.contents : null
  ];
}

function required<T>(value: T | null, column: string, id: number): T {
  if (value === null) throw new Error(`records.${column} is null (id=${id})`);
  return value;
}

function toRecord(row: Row): BabyRecord {
  const { id, started_at: startedAt, ended_at: endedAt } = row;
  switch (row.kind) {
    case "breast":
    case "sleep":
      return { id, kind: row.kind, startedAt, endedAt };
    case "bottle":
      return {
        id,
        kind: required(row.milk, "milk", id),
        startedAt,
        endedAt,
        amountMl: required(row.amount_ml, "amount_ml", id)
      };
    case "pumping":
      return {
        id,
        kind: "pumping",
        startedAt,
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

export function createRecordRepository(db: Pool): RecordRepository {
  const latestOf = (kinds: string) => `(
    SELECT * FROM records
    WHERE baby_id = $2 AND baby_id IN ${FAMILY_BABIES} AND kind IN (${kinds})
    ORDER BY started_at DESC, id DESC LIMIT 1
  )`;

  return {
    async create(userId, babyId, input) {
      const { rows } = await db.query<{ id: number }>(
        `INSERT INTO records
           (baby_id, kind, started_at, ended_at, milk, amount_ml, contents)
         SELECT id, $3, $4, $5, $6, $7, $8 FROM babies
         WHERE id = $2 AND id IN ${FAMILY_BABIES}
         RETURNING id`,
        [userId, babyId, ...toColumns(input)]
      );
      return rows[0]?.id ?? null;
    },
    async createOnce(userId, babyId, input) {
      const { rows } = await db.query<{ id: number }>(
        `WITH existing AS (
           SELECT id FROM records
           WHERE baby_id = $2 AND baby_id IN ${FAMILY_BABIES}
             AND kind = $3 AND started_at = $4
             AND milk IS NOT DISTINCT FROM $6
           LIMIT 1
         ), created AS (
           INSERT INTO records
             (baby_id, kind, started_at, ended_at, milk, amount_ml, contents)
           SELECT id, $3, $4, $5, $6, $7, $8 FROM babies
           WHERE id = $2 AND id IN ${FAMILY_BABIES}
             AND NOT EXISTS (SELECT 1 FROM existing)
           RETURNING id
         )
         SELECT id FROM existing UNION ALL SELECT id FROM created`,
        [userId, babyId, ...toColumns(input)]
      );
      return rows[0]?.id ?? null;
    },
    async update(userId, id, input) {
      const { rowCount } = await db.query(
        `UPDATE records
         SET kind = $3, started_at = $4, ended_at = $5,
             milk = $6, amount_ml = $7, contents = $8
         WHERE id = $2 AND baby_id IN ${FAMILY_BABIES}`,
        [userId, id, ...toColumns(input)]
      );
      return rowCount === 1;
    },
    async finish(userId, id, endedAt, amountMl) {
      const { rowCount } = await db.query(
        `UPDATE records
         SET ended_at = greatest($3, started_at),
             amount_ml = CASE WHEN kind = 'bottle'
               THEN coalesce($4, amount_ml) ELSE amount_ml END
         WHERE id = $2 AND kind NOT IN (${KINDS_WITHOUT_END}) AND ended_at IS NULL
           AND baby_id IN ${FAMILY_BABIES}`,
        [userId, id, endedAt, amountMl ?? null]
      );
      return rowCount === 1;
    },
    async remove(userId, id) {
      await db.query(
        `DELETE FROM records WHERE id = $2 AND baby_id IN ${FAMILY_BABIES}`,
        [userId, id]
      );
    },
    async listByDay(userId, babyId, dateKey) {
      const { start, end } = dayRange(dateKey);
      const { rows } = await db.query<Row>(
        `SELECT * FROM records
         WHERE baby_id = $2 AND baby_id IN ${FAMILY_BABIES}
           AND started_at < $4
           AND (
             started_at >= $3
             OR (kind = 'sleep' AND (ended_at IS NULL OR ended_at > $3))
           )
         ORDER BY started_at DESC, id DESC`,
        [userId, babyId, start, end]
      );
      return rows.map(toRecord);
    },
    async listOngoing(userId, babyId) {
      const { rows } = await db.query<Row>(
        `SELECT * FROM records
         WHERE baby_id = $2 AND baby_id IN ${FAMILY_BABIES}
           AND kind NOT IN (${KINDS_WITHOUT_END}) AND ended_at IS NULL
         ORDER BY started_at DESC, id DESC`,
        [userId, babyId]
      );
      return rows.map(toRecord);
    },
    async latest(userId, babyId) {
      const { rows } = await db.query<Row>(
        [
          latestOf("'breast', 'bottle'"),
          latestOf("'sleep'"),
          latestOf("'diaper'")
        ].join(" UNION ALL "),
        [userId, babyId]
      );
      const latest: LatestRecords = {
        feeding: null,
        sleep: null,
        diaper: null
      };
      for (const record of rows.map(toRecord)) {
        const { kind } = record;
        latest[kind === "sleep" || kind === "diaper" ? kind : "feeding"] =
          record;
      }
      return latest;
    },
    async countByBaby(userId) {
      const { rows } = await db.query<{ baby_id: number; total: number }>(
        `SELECT baby_id, count(*) AS total FROM records
         WHERE baby_id IN ${FAMILY_BABIES} GROUP BY baby_id`,
        [userId]
      );
      return new Map(rows.map((row) => [row.baby_id, row.total]));
    }
  };
}
