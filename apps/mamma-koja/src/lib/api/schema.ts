import type { Client } from "@libsql/client";

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kakao_id TEXT NOT NULL UNIQUE,
    nickname TEXT NOT NULL,
    email TEXT NOT NULL,
    is_app_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_app_admin IN (0, 1))
  ) STRICT`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT`,
  `CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    created_at INTEGER NOT NULL
  ) STRICT`,
  `CREATE TABLE IF NOT EXISTS members (
    family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
    PRIMARY KEY (family_id, user_id)
  ) STRICT`,
  "CREATE INDEX IF NOT EXISTS members_user ON members (user_id)",
  // family_id 가 비어 있으면 새 가족을 만드는 링크다.
  `CREATE TABLE IF NOT EXISTS invites (
    token_hash TEXT PRIMARY KEY,
    family_id TEXT REFERENCES families (id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT`,
  `CREATE TABLE IF NOT EXISTS babies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (name <> ''),
    birth_date TEXT NOT NULL
  ) STRICT`,
  "CREATE INDEX IF NOT EXISTS babies_family ON babies (family_id)",
  `CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    baby_id INTEGER NOT NULL REFERENCES babies (id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('breast', 'bottle', 'sleep', 'diaper')),
    started_at INTEGER NOT NULL,
    ended_at INTEGER CHECK (ended_at IS NULL OR ended_at >= started_at),
    milk TEXT CHECK (milk IN ('formula', 'expressed')),
    amount_ml INTEGER CHECK (amount_ml > 0),
    contents TEXT CHECK (contents IN ('pee', 'poop', 'both')),
    CHECK ((kind = 'bottle') = (milk IS NOT NULL AND amount_ml IS NOT NULL)),
    CHECK ((kind = 'diaper') = (contents IS NOT NULL)),
    CHECK (kind <> 'diaper' OR ended_at IS NULL)
  ) STRICT`,
  "CREATE INDEX IF NOT EXISTS records_baby_started_at ON records (baby_id, started_at)"
];

export async function createSchema(db: Client): Promise<void> {
  await db.batch(TABLES, "write");
}
