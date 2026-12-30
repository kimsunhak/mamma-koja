import { defineConfig, devices } from "@playwright/test";
import { SERVERS } from "./tests/e2e/servers";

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
  webServer: SERVERS.map(({ port, url, dataDir }) => ({
    command: `pnpm exec next start -H 127.0.0.1 -p ${port}`,
    url,
    env: { MAMMA_KOJA_DATA_DIR: dataDir }
  }))
});
