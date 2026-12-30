import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { appOrigin, databaseConfig } from "./server-config";

beforeEach(() => {
  for (const name of [
    "VERCEL",
    "APP_ORIGIN",
    "TURSO_DATABASE_URL",
    "TURSO_AUTH_TOKEN",
    "VERCEL_PROJECT_PRODUCTION_URL"
  ]) {
    vi.stubEnv(name, undefined);
  }
});

afterEach(() => vi.unstubAllEnvs());

it("Vercel 에서 데이터베이스 주소가 없으면 파일로 대신하지 않고 실패한다", () => {
  vi.stubEnv("VERCEL", "1");
  expect(() => databaseConfig()).toThrow("TURSO_DATABASE_URL");
});

it("내 컴퓨터에서는 예전 기록과 다른 개발용 파일을 쓴다", () => {
  expect(databaseConfig().url).toMatch(/^file:.*\/data\/development\.db$/);
});

it("Vercel 에서는 배포된 주소를 쓰고, 주소를 모르면 실패한다", () => {
  vi.stubEnv("VERCEL", "1");
  expect(() => appOrigin()).toThrow("VERCEL_PROJECT_PRODUCTION_URL");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "mamma-koja.vercel.app");
  expect(appOrigin()).toBe("https://mamma-koja.vercel.app");
});
