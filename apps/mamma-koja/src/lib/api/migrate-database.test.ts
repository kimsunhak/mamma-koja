import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Pool } from "pg";
import { beforeEach, expect, it } from "vitest";
import { createBabyRepository } from "./babies";
import { migrateDatabase } from "./migrate-database";
import { addFamily, openTestDatabase } from "./test-database";

let db: Pool;

beforeEach(async () => {
  db = await openTestDatabase();
});

/** 실행 기록을 남기기 전에 만든 데이터베이스와 같은 상태로 되돌린다. */
async function revertToFirstTables() {
  await db.query(
    "DROP TABLE baby_photos, album_photos, watch_pairings, watches, watch_code_failures"
  );
  await db.query("ALTER TABLE members DROP COLUMN description");
  await db.query(`ALTER TABLE records
    DROP CONSTRAINT records_pumping_check,
    DROP CONSTRAINT records_kind_check,
    ADD CONSTRAINT records_kind_check
      CHECK (kind IN ('breast', 'bottle', 'sleep', 'diaper'))`);
  await db.query("DROP SCHEMA migrations CASCADE");
}

it("Supabase 의 공개 API 가 읽을 수 있는 테이블을 남기지 않는다", async () => {
  const { rows } = await db.query<{ tablename: string; rowsecurity: boolean }>(
    "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public'"
  );
  expect(rows).toHaveLength(12);
  expect(rows.filter((table) => !table.rowsecurity)).toEqual([]);
});

it("이미 실행한 변경은 다시 실행하지 않는다", async () => {
  expect(await migrateDatabase(db)).toEqual([]);
});

it("실행 기록 없이 쓰던 데이터베이스는 데이터를 남기고 빠진 테이블만 만든다", async () => {
  const { adminId, familyId } = await addFamily(db, "콩이");
  const babies = createBabyRepository(db);
  await babies.add(adminId, familyId, {
    name: "콩이",
    birthDate: "2026-10-17"
  });
  const before = await babies.list(adminId);
  await revertToFirstTables();

  await migrateDatabase(db);
  expect(await babies.list(adminId)).toEqual(before);
});

it("중간에 실패하면 앞의 변경도 모두 되돌린다", async () => {
  await db.query("DROP SCHEMA migrations CASCADE");
  const dir = mkdtempSync(path.join(tmpdir(), "mamma-koja-migrations-"));
  writeFileSync(
    path.join(dir, "0001_ok.sql"),
    "CREATE TABLE halfway (id INT);"
  );
  writeFileSync(path.join(dir, "0002_broken.sql"), "CREATE TABLE;");
  await expect(migrateDatabase(db, dir)).rejects.toThrow();
  rmSync(dir, { recursive: true });
  const { rows } = await db.query(
    "SELECT to_regclass('public.halfway') AS halfway"
  );
  expect(rows).toEqual([{ halfway: null }]);

  // 다음 테스트를 위해 원래 테이블로 돌려놓는다.
  await revertToFirstTables();
  await migrateDatabase(db);
});
