import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";
import type { Pool } from "pg";

const MIGRATIONS_DIR = fileURLToPath(
  new URL("../../../migrations", import.meta.url)
);

/** 아직 실행하지 않은 SQL 파일을 번호 순서로 실행하고, 실행한 파일의 이름을 돌려준다. */
export async function migrateDatabase(
  db: Pool,
  dir = MIGRATIONS_DIR
): Promise<string[]> {
  const client = await db.connect();
  try {
    const applied = await runner({
      dbClient: client,
      dir,
      direction: "up",
      migrationsTable: "applied",
      // public 에 두면 Supabase 의 공개 API 로 열린다.
      migrationsSchema: "migrations",
      createMigrationsSchema: true,
      // 하나라도 실패하면 모두 되돌린다.
      singleTransaction: true,
      // 배포가 겹치면 먼저 시작한 쪽이 끝날 때까지 기다린다.
      advisoryLockMode: "wait",
      logger: { info: () => {}, warn: console.warn, error: console.error }
    });
    return applied.map(({ name }) => name);
  } finally {
    // 잠금이 남지 않도록 연결을 다시 쓰지 않는다.
    client.release(true);
  }
}
