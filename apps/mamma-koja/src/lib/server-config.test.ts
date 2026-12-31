import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  appOrigin,
  databaseUrl,
  migrationDatabaseUrl,
  photoStorageConfig
} from "./server-config";

beforeEach(() => {
  for (const name of [
    "VERCEL",
    "APP_ORIGIN",
    "POSTGRES_URL",
    "SUPABASE_URL",
    "SUPABASE_SECRET_KEY",
    "VERCEL_PROJECT_PRODUCTION_URL"
  ]) {
    vi.stubEnv(name, undefined);
  }
});

afterEach(() => vi.unstubAllEnvs());

it("Vercel 에서 데이터베이스 주소가 없으면 개발용으로 대신하지 않고 실패한다", () => {
  vi.stubEnv("VERCEL", "1");
  expect(() => databaseUrl()).toThrow("POSTGRES_URL");
});

it("내 컴퓨터에서는 개발용 데이터베이스를 쓴다", () => {
  expect(new URL(databaseUrl()).hostname).toBe("127.0.0.1");
});

it("데이터베이스를 바꿀 때는 연결이 유지되는 주소를 쓴다", () => {
  vi.stubEnv("POSTGRES_URL", "postgres://a:b%40c@pooler.example.com:6543/db");
  expect(migrationDatabaseUrl()).toBe(
    "postgres://a:b%40c@pooler.example.com:5432/db"
  );
  vi.stubEnv("POSTGRES_URL", undefined);
  expect(migrationDatabaseUrl()).toBe(databaseUrl());
});

it("Vercel 에서 사진 저장소의 주소나 열쇠가 없으면 실패한다", () => {
  expect(new URL(photoStorageConfig().url).hostname).toBe("127.0.0.1");
  vi.stubEnv("VERCEL", "1");
  expect(() => photoStorageConfig()).toThrow("SUPABASE_URL");
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  expect(() => photoStorageConfig()).toThrow("SUPABASE_SECRET_KEY");
});

it("Vercel 에서는 배포된 주소를 쓰고, 주소를 모르면 실패한다", () => {
  vi.stubEnv("VERCEL", "1");
  expect(() => appOrigin()).toThrow("VERCEL_PROJECT_PRODUCTION_URL");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "mamma-koja.vercel.app");
  expect(appOrigin()).toBe("https://mamma-koja.vercel.app");
});
