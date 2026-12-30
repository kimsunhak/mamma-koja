/* eslint-disable no-empty-pattern -- Playwright 는 첫 인자로 구조 분해 패턴만 받는다. */
import { test as base, type TestInfo } from "@playwright/test";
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
