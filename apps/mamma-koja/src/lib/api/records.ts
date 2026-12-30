import type Database from "better-sqlite3";
import type { RecordInput } from "@/lib/record-input";
import { dayRange } from "@/lib/time";
import type { RecordOwner } from "./baby-types";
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
type Owner = { owner: RecordOwner };

export type RecordRepository = {
  create(owner: RecordOwner, input: RecordInput): number;
  /** 대상이 이미 삭제되어 고칠 것이 없으면 false */
  update(id: number, input: RecordInput): boolean;
  /** 이미 끝났거나 삭제되어 끝낼 것이 없으면 false */
  finish(id: number, endedAt: number): boolean;
  remove(id: number): void;
  /** 그날 시작한 기록과, 전날부터 이어진 수면 */
  listByDay(owner: RecordOwner, dateKey: string): BabyRecord[];
  listOngoing(owner: RecordOwner): BabyRecord[];
  latest(owner: RecordOwner): LatestRecords;
  count(owner: RecordOwner): number;
};

function hasOwnerColumn(db: Database.Database): boolean {
  return (
    db
      .prepare("SELECT 1 FROM pragma_table_info('records') WHERE name = ?")
      .get("baby_id") !== undefined
  );
}

export function migrateRecords(db: Database.Database): void {
  db.transaction(() => {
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
    `);
    // 아기를 구분하지 않던 기록은 그때 있던 한 명의 것이다.
    if (!hasOwnerColumn(db)) {
      db.exec(`
        ALTER TABLE records
        ADD COLUMN baby_id INTEGER REFERENCES babies (id) ON DELETE CASCADE;
        UPDATE records SET baby_id = (SELECT min(id) FROM babies);
        DROP INDEX IF EXISTS records_started_at;
        CREATE INDEX records_baby_started_at ON records (baby_id, started_at);
      `);
    }
  }).immediate();
}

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

export function createRecordRepository(
  db: Database.Database
): RecordRepository {
  const insert = db.prepare<Columns & Owner>(`
    INSERT INTO records
      (baby_id, kind, started_at, ended_at, milk, amount_ml, contents)
    VALUES
      (@owner, @kind, @started_at, @ended_at, @milk, @amount_ml, @contents)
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
  // 주인이 없는 기록도 같은 조건으로 찾도록 `=` 대신 `IS` 로 비교한다.
  const byDay = db.prepare<Owner & { start: number; end: number }, Row>(`
    SELECT * FROM records
    WHERE baby_id IS @owner AND started_at < @end
      AND (
        started_at >= @start
        OR (kind = 'sleep' AND (ended_at IS NULL OR ended_at > @start))
      )
    ORDER BY started_at DESC, id DESC
  `);
  const ongoing = db.prepare<[RecordOwner], Row>(`
    SELECT * FROM records
    WHERE baby_id IS ? AND kind <> 'diaper' AND ended_at IS NULL
    ORDER BY started_at DESC, id DESC
  `);
  const latestOf = (kinds: RecordKind[]) => {
    const placeholders = kinds.map(() => "?").join(", ");
    const statement = db.prepare<[RecordOwner, ...RecordKind[]], Row>(`
      SELECT * FROM records WHERE baby_id IS ? AND kind IN (${placeholders})
      ORDER BY started_at DESC, id DESC LIMIT 1
    `);
    return (owner: RecordOwner) => {
      const row = statement.get(owner, ...kinds);
      return row ? toRecord(row) : null;
    };
  };
  const count = db
    .prepare<[RecordOwner], number>(
      "SELECT count(*) FROM records WHERE baby_id IS ?"
    )
    .pluck();
  const latestFeeding = latestOf(["breast", "bottle"]);
  const latestSleep = latestOf(["sleep"]);
  const latestDiaper = latestOf(["diaper"]);

  return {
    create: (owner, input) =>
      Number(insert.run({ ...toColumns(input), owner }).lastInsertRowid),
    update: (id, input) =>
      update.run({ ...toColumns(input), id }).changes === 1,
    finish: (id, endedAt) => finish.run({ id, endedAt }).changes === 1,
    remove: (id) => {
      remove.run(id);
    },
    listByDay: (owner, dateKey) =>
      byDay.all({ owner, ...dayRange(dateKey) }).map(toRecord),
    listOngoing: (owner) => ongoing.all(owner).map(toRecord),
    latest: (owner) => ({
      feeding: latestFeeding(owner),
      sleep: latestSleep(owner),
      diaper: latestDiaper(owner)
    }),
    count: (owner) => count.get(owner)!
  };
}
