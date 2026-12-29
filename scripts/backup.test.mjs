import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, it } from "vitest";
import { backupDatabase } from "./backup.mjs";

let dataDir;

beforeEach(() => {
  dataDir = mkdtempSync(path.join(tmpdir(), "baby-house-backup-"));
});

afterEach(() => {
  rmSync(dataDir, { recursive: true });
});

it("열 수 있는 사본을 만들고 오래된 백업부터 지운다", async () => {
  const db = new Database(path.join(dataDir, "baby-house.db"));
  db.exec("CREATE TABLE t (v TEXT); INSERT INTO t VALUES ('기록')");
  db.close();

  for (const dateKey of ["2026-12-27", "2026-12-28", "2026-12-29"]) {
    await backupDatabase({ dataDir, dateKey, keep: 2 });
  }

  const backups = path.join(dataDir, "backups");
  expect(readdirSync(backups).sort()).toEqual([
    "baby-house-2026-12-28.db",
    "baby-house-2026-12-29.db",
  ]);
  const copy = new Database(path.join(backups, "baby-house-2026-12-29.db"));
  expect(copy.prepare("SELECT v FROM t").get()).toEqual({ v: "기록" });
  copy.close();
});

it("데이터 파일이 없으면 빈 백업을 만들지 않고 실패한다", async () => {
  await expect(
    backupDatabase({ dataDir, dateKey: "2026-12-29" }),
  ).rejects.toThrow();
  expect(readdirSync(path.join(dataDir, "backups"))).toEqual([]);
});
