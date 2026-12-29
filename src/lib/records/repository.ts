import type Database from "better-sqlite3";
import { dayRange } from "../time";
import type { BabyRecord, RecordInput, RecordKind } from "./record";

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

export type LatestRecords = {
  feeding: BabyRecord | null;
  sleep: BabyRecord | null;
  diaper: BabyRecord | null;
};

export type RecordRepository = {
  create(input: RecordInput): number;
  /** 대상이 이미 삭제되어 고칠 것이 없으면 false */
  update(id: number, input: RecordInput): boolean;
  /** 이미 끝났거나 삭제되어 끝낼 것이 없으면 false */
  finish(id: number, endedAt: number): boolean;
  remove(id: number): void;
  /** 그날 시작한 기록과, 전날부터 이어진 수면 */
  listByDay(dateKey: string): BabyRecord[];
  listOngoing(): BabyRecord[];
  latest(): LatestRecords;
};

export function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL CHECK (kind IN ('breast', 'bottle', 'sleep', 'diaper')),
      started_at INTEGER NOT NULL,
      ended_at INTEGER CHECK (ended_at IS NULL OR ended_at >= started_at),
      milk TEXT CHECK (milk IN ('formula', 'expressed')),
      amount_ml INTEGER CHECK (amount_ml > 0),
      contents TEXT CHECK (contents IN ('pee', 'poop', 'both')),
      CHECK ((kind = 'bottle') = (milk IS NOT NULL AND amount_ml IS NOT NULL)),
      CHECK ((kind = 'diaper') = (contents IS NOT NULL)),
      CHECK (kind <> 'diaper' OR ended_at IS NULL)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS records_started_at ON records (started_at);
  `);
}

function toColumns(input: RecordInput): Columns {
  return {
    kind: input.kind,
    started_at: input.startedAt,
    ended_at: input.kind === "diaper" ? null : input.endedAt,
    milk: input.kind === "bottle" ? input.milk : null,
    amount_ml: input.kind === "bottle" ? input.amountMl : null,
    contents: input.kind === "diaper" ? input.contents : null,
  };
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
        kind: "bottle",
        startedAt,
        endedAt,
        milk: required(row.milk, "milk", id),
        amountMl: required(row.amount_ml, "amount_ml", id),
      };
    case "diaper":
      return {
        id,
        kind: "diaper",
        startedAt,
        contents: required(row.contents, "contents", id),
      };
  }
}

export function createRecordRepository(
  db: Database.Database,
): RecordRepository {
  const insert = db.prepare<Columns>(`
    INSERT INTO records (kind, started_at, ended_at, milk, amount_ml, contents)
    VALUES (@kind, @started_at, @ended_at, @milk, @amount_ml, @contents)
  `);
  const update = db.prepare<Columns & { id: number }>(`
    UPDATE records
    SET kind = @kind, started_at = @started_at, ended_at = @ended_at,
        milk = @milk, amount_ml = @amount_ml, contents = @contents
    WHERE id = @id
  `);
  const finish = db.prepare<{ id: number; endedAt: number }>(`
    UPDATE records SET ended_at = max(@endedAt, started_at)
    WHERE id = @id AND kind <> 'diaper' AND ended_at IS NULL
  `);
  const remove = db.prepare<[number]>("DELETE FROM records WHERE id = ?");
  const byDay = db.prepare<{ start: number; end: number }, Row>(`
    SELECT * FROM records
    WHERE started_at < @end
      AND (
        started_at >= @start
        OR (kind = 'sleep' AND (ended_at IS NULL OR ended_at > @start))
      )
    ORDER BY started_at DESC, id DESC
  `);
  const ongoing = db.prepare<[], Row>(`
    SELECT * FROM records
    WHERE kind <> 'diaper' AND ended_at IS NULL
    ORDER BY started_at DESC, id DESC
  `);
  const latestOf = (kinds: RecordKind[]) => {
    const placeholders = kinds.map(() => "?").join(", ");
    const statement = db.prepare<RecordKind[], Row>(`
      SELECT * FROM records WHERE kind IN (${placeholders})
      ORDER BY started_at DESC, id DESC LIMIT 1
    `);
    return () => {
      const row = statement.get(...kinds);
      return row ? toRecord(row) : null;
    };
  };
  const latestFeeding = latestOf(["breast", "bottle"]);
  const latestSleep = latestOf(["sleep"]);
  const latestDiaper = latestOf(["diaper"]);

  return {
    create: (input) => Number(insert.run(toColumns(input)).lastInsertRowid),
    update: (id, input) =>
      update.run({ ...toColumns(input), id }).changes === 1,
    finish: (id, endedAt) => finish.run({ id, endedAt }).changes === 1,
    remove: (id) => {
      remove.run(id);
    },
    listByDay: (dateKey) => byDay.all(dayRange(dateKey)).map(toRecord),
    listOngoing: () => ongoing.all().map(toRecord),
    latest: () => ({
      feeding: latestFeeding(),
      sleep: latestSleep(),
      diaper: latestDiaper(),
    }),
  };
}
