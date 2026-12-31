import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { migrateDatabase } from "../src/lib/api/migrate-database";
import { openDatabase } from "../src/lib/api/open-database";

/** 설치 없이 쓰는 Postgres 를 켜고 주소를 돌려준다. `dataDir` 이 없으면 끌 때 기록이 사라진다. */
export async function startLocalPostgres({
  port,
  dataDir
}: {
  port: number;
  dataDir?: string;
}): Promise<string> {
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const server = new PGLiteSocketServer({
    db: await PGlite.create(dataDir),
    port,
    maxConnections: 20
  });
  await server.start();
  const url = `postgres://postgres@${server.getServerConn()}/postgres`;
  const db = openDatabase(url);
  await migrateDatabase(db);
  await db.end();
  return url;
}
