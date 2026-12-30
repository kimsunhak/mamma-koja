import type Database from "better-sqlite3";
import type { BabyProfile } from "./baby-profile-types";

type Row = { name: string; birth_date: string };

export type BabyProfileRepository = {
  /** 아직 저장한 적이 없으면 null */
  find(): BabyProfile | null;
  save(profile: BabyProfile): void;
};

export function migrateBabyProfile(db: Database.Database): void {
  // 아기는 한 명이라 한 줄만 허용한다.
  db.exec(`
    CREATE TABLE IF NOT EXISTS baby_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL CHECK (name <> ''),
      birth_date TEXT NOT NULL
    ) STRICT;
  `);
}

export function createBabyProfileRepository(
  db: Database.Database
): BabyProfileRepository {
  const find = db.prepare<[], Row>("SELECT name, birth_date FROM baby_profile");
  const save = db.prepare<BabyProfile>(`
    INSERT INTO baby_profile (id, name, birth_date)
    VALUES (1, @name, @birthDate)
    ON CONFLICT (id) DO UPDATE
    SET name = excluded.name, birth_date = excluded.birth_date
  `);

  return {
    find: () => {
      const row = find.get();
      return row ? { name: row.name, birthDate: row.birth_date } : null;
    },
    save: (profile) => {
      save.run(profile);
    }
  };
}
