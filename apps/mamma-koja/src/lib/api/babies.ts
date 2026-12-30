import type Database from "better-sqlite3";
import type { Baby, BabyProfile, RecordOwner } from "./baby-types";

type Row = { id: number; name: string; birth_date: string };

export type BabyRepository = {
  /** 추가한 순서 */
  list(): Baby[];
  /** 첫 아기라면 아기 정보 없이 남긴 기록의 주인이 된다. */
  add(profile: BabyProfile): number;
  /** 대상이 이미 삭제되어 고칠 것이 없으면 false */
  update(id: number, profile: BabyProfile): boolean;
  /** 기록도 함께 지운다. 마지막 한 명이라 지우지 않았으면 false */
  remove(id: number): boolean;
  /** 아기 목록이 그사이 바뀌어 이 주인으로 기록하면 안 되면 false */
  canRecord(owner: RecordOwner): boolean;
};

function hasTable(db: Database.Database, name: string): boolean {
  return (
    db
      .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = ?")
      .get(name) !== undefined
  );
}

/** `records` 가 이 테이블을 참조하므로 먼저 실행한다. */
export function migrateBabies(db: Database.Database): void {
  db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS babies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL CHECK (name <> ''),
        birth_date TEXT NOT NULL
      ) STRICT;
    `);
    // 아기를 한 명만 저장하던 테이블이다. 남겨 두면 지운 아기가 다시 생긴다.
    if (hasTable(db, "baby_profile")) {
      db.exec(`
        INSERT INTO babies (name, birth_date)
        SELECT name, birth_date FROM baby_profile;
        DROP TABLE baby_profile;
      `);
    }
  }).immediate();
}

export function createBabyRepository(db: Database.Database): BabyRepository {
  const list = db.prepare<[], Row>(
    "SELECT id, name, birth_date FROM babies ORDER BY id"
  );
  const insert = db.prepare<BabyProfile>(
    "INSERT INTO babies (name, birth_date) VALUES (@name, @birthDate)"
  );
  const adoptRecords = db.prepare<[number]>(
    "UPDATE records SET baby_id = ? WHERE baby_id IS NULL"
  );
  const update = db.prepare<Baby>(
    "UPDATE babies SET name = @name, birth_date = @birthDate WHERE id = @id"
  );
  const remove = db.prepare<[number]>("DELETE FROM babies WHERE id = ?");

  const listBabies = () =>
    list.all().map((row) => ({
      id: row.id,
      name: row.name,
      birthDate: row.birth_date
    }));

  return {
    list: listBabies,
    add: db.transaction((profile: BabyProfile) => {
      const id = Number(insert.run(profile).lastInsertRowid);
      adoptRecords.run(id);
      return id;
    }),
    update: (id, profile) => update.run({ ...profile, id }).changes === 1,
    remove: db.transaction((id: number) => {
      const babies = listBabies();
      const isLastBaby = babies.length === 1 && babies[0]?.id === id;
      if (isLastBaby) return false;
      remove.run(id);
      return true;
    }),
    canRecord: (owner) => {
      const babies = listBabies();
      return owner === null
        ? babies.length === 0
        : babies.some((baby) => baby.id === owner);
    }
  };
}
