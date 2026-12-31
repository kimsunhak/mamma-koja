import { Pool, type PoolClient, types } from "pg";
import { databaseUrl } from "@/lib/server-config";
import { SUPABASE_ROOT_CA } from "./supabase-ca";

const LOCAL_HOST = "127.0.0.1";

// 시각과 개수는 안전한 정수 범위 안이라 문자열 대신 숫자로 읽는다.
types.setTypeParser(types.builtins.INT8, Number);

export function openDatabase(address = databaseUrl()): Pool {
  const url = new URL(address);
  // 주소의 sslmode 가 아래 인증서 설정을 덮어쓰지 않게 한다.
  url.searchParams.delete("sslmode");
  const db = new Pool({
    connectionString: url.href,
    ssl: url.hostname === LOCAL_HOST ? false : { ca: SUPABASE_ROOT_CA },
    max: 5,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000
  });
  // 쉬던 연결이 끊긴 것은 다음 질의가 새로 연결하면 된다. 듣지 않으면 서버가 멈춘다.
  db.on("error", (error) => console.error("쉬던 연결이 끊겼다", error));
  return db;
}

/** 중간에 실패하면 모두 되돌린다. */
export async function inTransaction<T>(
  db: Pool,
  run: (transaction: PoolClient) => Promise<T>
): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    client.release();
    return result;
  } catch (error) {
    // 연결을 버리면 데이터베이스가 끝나지 않은 변경을 되돌린다.
    client.release(true);
    throw error;
  }
}
