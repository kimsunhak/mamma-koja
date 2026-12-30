import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import {
  type BabyRepository,
  createBabyRepository,
  migrateBabies
} from "./babies";
import { createRecordRepository, migrateRecords } from "./records";

const KONG = { name: "콩이", birthDate: "2026-10-17" };
const PAT = { name: "팥이", birthDate: "2026-10-18" };

const DAY = "2026-12-29";
const DIAPER = {
  kind: "diaper",
  startedAt: Date.parse(`${DAY}T01:00:00+09:00`),
  contents: "pee"
} as const;

let db: Database.Database;
let babies: BabyRepository;

function open() {
  migrateBabies(db);
  migrateRecords(db);
  babies = createBabyRepository(db);
}

beforeEach(() => {
  db = new Database(":memory:");
});

describe("아기 저장소", () => {
  beforeEach(open);

  it("추가한 순서대로 돌려준다", () => {
    expect(babies.list()).toEqual([]);
    const kong = babies.add(KONG);
    const pat = babies.add(PAT);
    expect(babies.list()).toEqual([
      { ...KONG, id: kong },
      { ...PAT, id: pat }
    ]);
  });

  it("고른 아기의 정보만 고친다", () => {
    const kong = babies.add(KONG);
    const pat = babies.add(PAT);
    const changed = { name: "서아", birthDate: "2026-10-19" };

    expect(babies.update(pat, changed)).toBe(true);
    expect(babies.list()).toEqual([
      { ...KONG, id: kong },
      { ...changed, id: pat }
    ]);
    expect(babies.update(pat + 1, changed)).toBe(false);
  });

  it("아기를 지우면 그 아기의 기록만 함께 지운다", () => {
    const kong = babies.add(KONG);
    const pat = babies.add(PAT);
    const records = createRecordRepository(db);
    records.create(kong, DIAPER);
    records.create(pat, DIAPER);

    expect(babies.remove(pat)).toBe(true);
    expect(babies.list()).toEqual([{ ...KONG, id: kong }]);
    expect(records.count(kong)).toBe(1);
    expect(records.count(pat)).toBe(0);
  });

  it("다른 기기에서 이미 지운 아기를 지워도 성공으로 본다", () => {
    babies.add(KONG);
    const pat = babies.add(PAT);
    babies.remove(pat);
    expect(babies.remove(pat)).toBe(true);
  });

  it("마지막 한 명은 기록과 함께 남긴다", () => {
    const kong = babies.add(KONG);
    const records = createRecordRepository(db);
    records.create(kong, DIAPER);

    expect(babies.remove(kong)).toBe(false);
    expect(babies.list()).toEqual([{ ...KONG, id: kong }]);
    expect(records.count(kong)).toBe(1);
  });

  it("아기를 넣기 전에 남긴 기록은 처음 추가한 아기의 것이 된다", () => {
    const records = createRecordRepository(db);
    const id = records.create(null, DIAPER);
    const kong = babies.add(KONG);
    const pat = babies.add(PAT);

    expect(records.listByDay(kong, DAY)).toEqual([{ ...DIAPER, id }]);
    expect(records.listByDay(pat, DAY)).toEqual([]);
  });

  it("지금 목록에 있는 아기에게만 기록할 수 있다", () => {
    expect(babies.canRecord(null)).toBe(true);
    const kong = babies.add(KONG);
    const pat = babies.add(PAT);
    babies.remove(pat);

    expect(babies.canRecord(kong)).toBe(true);
    expect(babies.canRecord(pat)).toBe(false);
    expect(babies.canRecord(null)).toBe(false);
  });
});

describe("아기를 한 명만 저장하던 데이터베이스", () => {
  beforeEach(() => {
    db.exec(`
      CREATE TABLE records (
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
      CREATE INDEX records_started_at ON records (started_at);
      CREATE TABLE baby_profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL CHECK (name <> ''),
        birth_date TEXT NOT NULL
      ) STRICT;
      INSERT INTO records (id, kind, started_at, contents)
      VALUES (7, 'diaper', ${DIAPER.startedAt}, 'pee');
    `);
  });

  it("저장한 아기와 기록이 그대로 이어진다", () => {
    db.exec("INSERT INTO baby_profile VALUES (1, '콩이', '2026-10-17')");
    open();

    const [kong] = babies.list();
    expect(kong).toMatchObject(KONG);
    expect(createRecordRepository(db).listByDay(kong!.id, DAY)).toEqual([
      { ...DIAPER, id: 7 }
    ]);
  });

  it("아기 정보가 없었으면 기록만 이어진다", () => {
    open();
    expect(babies.list()).toEqual([]);
    expect(createRecordRepository(db).listByDay(null, DAY)).toHaveLength(1);
  });

  it("앱을 여러 번 다시 켜도 고친 아기와 지운 아기가 되돌아가지 않는다", () => {
    db.exec("INSERT INTO baby_profile VALUES (1, '콩이', '2026-10-17')");
    open();
    const pat = babies.add(PAT);
    babies.remove(babies.list()[0]!.id);
    open();

    expect(babies.list()).toEqual([{ ...PAT, id: pat }]);
    expect(createRecordRepository(db).count(pat)).toBe(0);
  });
});
