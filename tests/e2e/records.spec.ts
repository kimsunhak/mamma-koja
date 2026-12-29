import path from "node:path";
import type { Page } from "@playwright/test";
import Database from "better-sqlite3";
import { shiftDateKey, toDateKey } from "../../src/lib/time";
import { expect, test } from "./test";

test.beforeEach(async ({ page, dataDir }) => {
  const db = new Database(path.join(dataDir, "baby-house.db"));
  db.exec("DELETE FROM records");
  db.close();
  await page.goto("/");
});

const today = () => toDateKey(Date.now());

function openForm(page: Page, kind: string) {
  return page
    .getByRole("region", { name: "기록하기" })
    .getByRole("button", { name: kind })
    .click();
}

function todayList(page: Page) {
  return page.getByRole("region", { name: "오늘 기록" });
}

function comeBackToApp(page: Page) {
  return page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
}

test("모유수유를 시작하고 끝낸다", async ({ page }) => {
  await openForm(page, "모유수유");
  await page.getByRole("button", { name: "저장" }).click();

  const ongoing = page.getByRole("list", { name: "진행 중인 기록" });
  await expect(ongoing).toContainText("먹는 중");
  await ongoing.getByRole("button", { name: "다 먹었어요" }).click();

  await expect(ongoing).toBeHidden();
  await expect(todayList(page)).toContainText("모유수유");
});

test("분유는 끝낼 때 실제 먹은 양으로 고칠 수 있다", async ({ page }) => {
  await openForm(page, "분유·유축");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "먹은 양",
  );
  await page.getByRole("button", { name: "120" }).click();
  await page.getByRole("button", { name: "저장" }).click();

  await page.getByRole("button", { name: "다 먹었어요" }).click();
  await page.getByLabel("먹은 양").fill("90");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("분유 90ml");

  await page.getByRole("link", { name: "날짜별" }).click();
  await expect(page).toHaveURL(`/days/${today()}`);
  await expect(page.getByRole("main")).toContainText("90ml");
});

test("오전·오후로 입력한 어젯밤 수면을 어제 기록에 남긴다", async ({
  page,
}) => {
  const yesterday = shiftDateKey(today(), -1);
  await openForm(page, "수면");
  await page.getByText("깼어요").click();

  for (const [legend, hour, minute] of [
    ["잠든 시각", "9", "5"],
    ["깬 시각", "11", "35"],
  ]) {
    const field = page.getByRole("group", { name: legend, exact: true });
    await field.getByLabel(`${legend} 날짜`).fill(yesterday);
    await field.getByText("오후", { exact: true }).click();
    await field.getByLabel(`${legend} 시`, { exact: true }).selectOption(hour);
    await field.getByLabel(`${legend} 분`).selectOption(minute);
  }
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto(`/days/${today()}`);
  await page.getByRole("link", { name: "전날" }).click();
  await expect(page.getByRole("main")).toContainText(
    "오후 9:05 ~ 오후 11:35 (2시간 30분)",
  );
});

test("아직 오지 않은 시각은 저장하지 않는다", async ({ page }) => {
  await openForm(page, "모유수유");
  await page.getByLabel("먹기 시작한 시각 날짜").fill(shiftDateKey(today(), 1));
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "아직 오지 않은 시각",
  );
});

test("기저귀 기록을 고치고 지운다", async ({ page }) => {
  await openForm(page, "기저귀");
  await page.getByText("소변", { exact: true }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await todayList(page).getByRole("button", { name: "기저귀 소변" }).click();

  await page.getByText("둘 다").click();
  await page.getByRole("button", { name: "저장" }).click();
  await todayList(page)
    .getByRole("button", { name: "기저귀 소변·대변" })
    .click();

  await page.getByRole("button", { name: "지우기" }).click();
  await page.getByRole("button", { name: "정말 지우기" }).click();
  await expect(todayList(page)).toContainText("아직 기록이 없어요");
});

test("연결이 끊겨도 입력한 내용을 잃지 않는다", async ({ page, context }) => {
  await openForm(page, "분유·유축");
  await page.getByLabel("먹은 양").fill("75");

  await context.setOffline(true);
  await comeBackToApp(page);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "연결하지 못해",
  );
  await expect(page.getByLabel("먹은 양")).toHaveValue("75");

  await context.setOffline(false);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("분유 75ml");
});

test("다른 가족이 남긴 기록이 앱으로 돌아오면 보인다", async ({
  page,
  browser,
  baseURL,
}) => {
  const otherPhone = await browser.newPage({ baseURL });
  await otherPhone.goto("/");
  await openForm(page, "기저귀");
  await page.getByText("대변", { exact: true }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("기저귀 대변");

  await comeBackToApp(otherPhone);
  await expect(todayList(otherPhone)).toContainText("기저귀 대변");
  await otherPhone.close();
});

test("없는 날짜 주소는 찾을 수 없다고 답한다", async ({ page }) => {
  const response = await page.goto("/days/2026-02-30");
  expect(response?.status()).toBe(404);
});
