import type { Pool } from "pg";

const TABLES = `
  CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    kakao_id TEXT NOT NULL UNIQUE,
    nickname TEXT NOT NULL,
    email TEXT NOT NULL,
    is_app_admin BOOLEAN NOT NULL DEFAULT FALSE
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    created_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS members (
    -- 가족에 들어온 순서
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
    UNIQUE (family_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS members_user ON members (user_id);
  CREATE TABLE IF NOT EXISTS invites (
    token_hash TEXT PRIMARY KEY,
    -- 비어 있으면 새 가족을 만드는 링크다. 가족마다 초대 링크는 하나뿐이다.
    family_id TEXT UNIQUE REFERENCES families (id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS babies (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (name <> ''),
    birth_date TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS babies_family ON babies (family_id);
  CREATE TABLE IF NOT EXISTS baby_photos (
    baby_id BIGINT PRIMARY KEY REFERENCES babies (id) ON DELETE CASCADE,
    id TEXT NOT NULL UNIQUE,
    image BYTEA NOT NULL
  );
  CREATE TABLE IF NOT EXISTS records (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    baby_id BIGINT NOT NULL REFERENCES babies (id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('breast', 'bottle', 'sleep', 'diaper')),
    started_at BIGINT NOT NULL,
    ended_at BIGINT CHECK (ended_at >= started_at),
    milk TEXT CHECK (milk IN ('formula', 'expressed')),
    amount_ml INTEGER CHECK (amount_ml > 0),
    contents TEXT CHECK (contents IN ('pee', 'poop', 'both')),
    CHECK ((kind = 'bottle') = (milk IS NOT NULL AND amount_ml IS NOT NULL)),
    CHECK ((kind = 'diaper') = (contents IS NOT NULL)),
    CHECK (kind <> 'diaper' OR ended_at IS NULL)
  );
  CREATE INDEX IF NOT EXISTS records_baby_started_at
    ON records (baby_id, started_at);
`;

/**
 * Supabase 는 public 테이블을 인터넷에서 부르는 API 로도 연다.
 * 정책 없이 켜 두면 테이블 주인으로 접속하는 이 앱만 읽고 쓸 수 있다.
 */
const CLOSE_PUBLIC_API = [
  "users",
  "sessions",
  "families",
  "members",
  "invites",
  "babies",
  "baby_photos",
  "records"
]
  .map((table) => `ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`)
  .join("\n");

export async function createSchema(db: Pool): Promise<void> {
  await db.query(TABLES + CLOSE_PUBLIC_API);
}
