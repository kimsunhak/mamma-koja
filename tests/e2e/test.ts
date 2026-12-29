import { test as base } from "@playwright/test";
import { SERVERS } from "./servers";

export { expect } from "@playwright/test";

export const test = base.extend<{ dataDir: string }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright 는 첫 인자로 구조 분해 패턴만 받는다.
  baseURL: async ({}, use, testInfo) => {
    await use(SERVERS[testInfo.parallelIndex].url);
  },
  // biome-ignore lint/correctness/noEmptyPattern: Playwright 는 첫 인자로 구조 분해 패턴만 받는다.
  dataDir: async ({}, use, testInfo) => {
    await use(SERVERS[testInfo.parallelIndex].dataDir);
  },
});
