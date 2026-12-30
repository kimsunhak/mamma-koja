import path from "node:path";
import type { Page } from "@playwright/test";
import Database from "better-sqlite3";
import { formatDate, shiftMonthKey, toDateKey } from "../../src/lib/time";
import { expect, test } from "./test";

test.beforeEach(async ({ page, dataDir }) => {
  // 첫 화면을 열어야 서버가 테이블을 만든다.
  await page.goto("/");
  const db = new Database(path.join(dataDir, "mamma-koja.db"));
  db.exec("DELETE FROM baby_profile");
  db.close();
  await page.goto("/");
});

/** 어느 달에나 있고 이미 지난 날이 되도록 지난달 1일을 쓴다. */
const birthDate = () =>
  `${shiftMonthKey(toDateKey(Date.now()).slice(0, 7), -1)}-01`;

async function fillProfile(page: Page, name: string) {
  await page.getByLabel("이름").fill(name);
  await page.getByRole("button", { name: "생년월일" }).click();
  await page.getByRole("button", { name: "이전 달" }).click();
  await page.getByRole("button", { name: formatDate(birthDate()) }).click();
}

test("설정에서 넣은 이름과 나이가 홈에 보이고 다시 고칠 수 있다", async ({
  page
}) => {
  await page.getByRole("link", { name: "아기 정보 넣기" }).click();
  await expect(page).toHaveURL("/settings");
  await fillProfile(page, "콩이");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("status")).toContainText("저장했어요");

  await page.getByRole("link", { name: "홈" }).click();
  const sky = page.getByRole("banner");
  await expect(sky).toContainText("콩이");
  await expect(sky).toContainText(/태어난 지 \d+일 \(1개월\)/);
  await expect(page.getByRole("link", { name: "아기 정보 넣기" })).toBeHidden();

  await page.getByRole("link", { name: "설정" }).click();
  await expect(page.getByLabel("이름")).toHaveValue("콩이");
  await page.getByLabel("이름").fill("서아");
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("status")).toContainText("저장했어요");
  await page.getByRole("link", { name: "홈" }).click();
  await expect(sky).toContainText("서아");
});

test("생년월일을 고르지 않으면 저장하지 않고 안내한다", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("이름").fill("콩이");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "생년월일을 골라 주세요."
  );
  await expect(page.getByLabel("이름")).toHaveValue("콩이");
});
