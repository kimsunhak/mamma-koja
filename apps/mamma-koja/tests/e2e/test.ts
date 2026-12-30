/* eslint-disable no-empty-pattern -- Playwright 는 첫 인자로 구조 분해 패턴만 받는다. */
import path from "node:path";
import { test as base, type TestInfo } from "@playwright/test";
import Database from "better-sqlite3";
import { SERVERS } from "./servers";

export { expect } from "@playwright/test";

function serverFor({ parallelIndex }: TestInfo) {
  const server = SERVERS[parallelIndex];
  if (!server) throw new Error(`${parallelIndex}번 작업에 쓸 서버가 없다`);
  return server;
}

export const test = base.extend<{ dataDir: string }>({
  baseURL: async ({}, provide, testInfo) => {
    await provide(serverFor(testInfo).url);
  },
  dataDir: async ({}, provide, testInfo) => {
    await provide(serverFor(testInfo).dataDir);
  }
});

/** 서버가 첫 요청에서 테이블을 만든 뒤에 불러야 한다. */
export function clearData(dataDir: string): void {
  const db = new Database(path.join(dataDir, "mamma-koja.db"));
  db.exec("DELETE FROM records; DELETE FROM babies;");
  db.close();
}
