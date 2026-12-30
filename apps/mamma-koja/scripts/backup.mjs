import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

/** 앱 폴더에서 실행하므로 저장소 루트의 `data` 를 가리킨다. */
const DEFAULT_DATA_DIR = "../../data";
const KEEP_COUNT = 30;
const BACKUP_NAME = /^mamma-koja-\d{4}-\d{2}-\d{2}\.db$/;

export async function backupDatabase({ dataDir, dateKey, keep = KEEP_COUNT }) {
  const backupDir = path.join(dataDir, "backups");
  mkdirSync(backupDir, { recursive: true });
  const target = path.join(backupDir, `mamma-koja-${dateKey}.db`);
  // 복사가 중간에 끊겨도 같은 날의 정상 백업을 덮어쓰지 않도록 이름을 나중에 바꾼다.
  const partial = `${target}.partial`;
  rmSync(partial, { force: true });

  const db = new Database(path.join(dataDir, "mamma-koja.db"), {
    readonly: true,
    fileMustExist: true
  });
  try {
    await db.backup(partial);
  } finally {
    db.close();
  }
  renameSync(partial, target);

  const outdated = readdirSync(backupDir)
    .filter((name) => BACKUP_NAME.test(name))
    .sort()
    .slice(0, -keep);
  for (const name of outdated) rmSync(path.join(backupDir, name));
  return target;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dataDir = path.resolve(
    process.env.MAMMA_KOJA_DATA_DIR ?? DEFAULT_DATA_DIR
  );
  const dateKey = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul"
  }).format(new Date());
  console.log(`백업했어요: ${await backupDatabase({ dataDir, dateKey })}`);
}
