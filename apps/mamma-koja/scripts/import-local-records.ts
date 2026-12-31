import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { importLocalRecords } from "@/lib/api/import-local-records";
import { openDatabase } from "@/lib/api/open-database";
import { createSchema } from "@/lib/api/schema";

const DEFAULT_SOURCE = "../../data/mamma-koja.db";

async function main() {
  // 원본을 열면 잠금이나 임시 파일이 생길 수 있어 복사본을 읽는다.
  const workDir = mkdtempSync(path.join(tmpdir(), "mamma-koja-import-"));
  try {
    const copy = path.join(workDir, "source.db");
    copyFileSync(path.resolve(process.argv[2] ?? DEFAULT_SOURCE), copy);
    const source = new DatabaseSync(copy);
    const target = openDatabase();
    await createSchema(target);
    const result = await importLocalRecords(source, target);
    if (result.ok) {
      console.log(
        `${result.familyName}에 아기 ${result.babies}명과 기록 ${result.records}개를 옮겼어요.`
      );
    } else {
      console.error(result.message);
      process.exitCode = 1;
    }
    source.close();
    await target.end();
  } finally {
    rmSync(workDir, { recursive: true });
  }
}

void main();
