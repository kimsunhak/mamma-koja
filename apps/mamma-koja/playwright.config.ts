import { defineConfig, devices } from "@playwright/test";
import { KAKAO_CLIENT_ID, KAKAO_URL, SERVERS } from "./tests/e2e/servers";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: SERVERS.length,
  timeout: 15_000,
  use: {
    ...devices["iPhone 15"],
    defaultBrowserType: "chromium",
    locale: "ko-KR",
    // 휴대폰 시간대가 달라도 한국 시간으로 기록되는지 함께 확인한다.
    timezoneId: "America/New_York",
    trace: "retain-on-failure"
  },
  webServer: [
    { command: "pnpm exec tsx tests/e2e/kakao-stub.ts", url: KAKAO_URL },
    ...SERVERS.map(({ databasePort }) => ({
      command: `pnpm exec tsx scripts/local-database.ts ${databasePort}`,
      port: databasePort
    })),
    ...SERVERS.map(({ storagePort, storageUrl }) => ({
      command: `pnpm exec tsx scripts/local-storage.ts ${storagePort}`,
      url: storageUrl
    })),
    ...SERVERS.map(({ port, url, databaseUrl, storageUrl }) => ({
      command: `pnpm exec next start -H 127.0.0.1 -p ${port}`,
      url: `${url}/login`,
      env: {
        APP_ORIGIN: url,
        KAKAO_ISSUER: KAKAO_URL,
        KAKAO_REST_API_KEY: KAKAO_CLIENT_ID,
        KAKAO_CLIENT_SECRET: "e2e-secret",
        // 개발자의 셸에 실제 주소가 있어도 테스트가 닿지 않게 한다.
        POSTGRES_URL: databaseUrl,
        SUPABASE_URL: storageUrl,
        SUPABASE_SECRET_KEY: "e2e-secret",
        VERCEL: ""
      }
    }))
  ]
});
