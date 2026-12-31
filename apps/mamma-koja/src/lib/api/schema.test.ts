import { expect, it } from "vitest";
import { openTestDatabase } from "./test-database";

it("Supabase 의 공개 API 가 읽을 수 있는 테이블을 남기지 않는다", async () => {
  const db = await openTestDatabase();
  const { rows } = await db.query<{ tablename: string; rowsecurity: boolean }>(
    "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public'"
  );
  expect(rows).toHaveLength(7);
  expect(rows.filter((table) => !table.rowsecurity)).toEqual([]);
});
