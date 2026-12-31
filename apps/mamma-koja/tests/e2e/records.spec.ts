import type { Locator, Page } from "@playwright/test";
import {
  formatDate,
  shiftDateKey,
  shiftMonthKey,
  toDateKey,
  toMonthKey
} from "../../src/lib/time";
import { addBabies, expect, test } from "./test";

test.beforeEach(async ({ page, db, household }) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/");
});

const today = () => toDateKey(Date.now());

function openForm(page: Page, kind: string) {
  return page
    .getByRole("region", { name: "기록하기" })
    .getByRole("button", { name: kind, exact: true })
    .click();
}

function todayList(page: Page) {
  return page.getByRole("region", { name: "오늘 기록" });
}

async function pickDate(field: Locator, dateKey: string) {
  await field.getByRole("button", { name: "날짜" }).click();
  if (toMonthKey(dateKey) !== toMonthKey(today())) {
    await field.getByRole("button", { name: "이전 달" }).click();
  }
  await field.getByRole("button", { name: formatDate(dateKey) }).click();
}

function comeBackToApp(page: Page) {
  return page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange"))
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
  await openForm(page, "분유수유");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "먹은 양"
  );
  await page.getByRole("button", { name: "120" }).click();
  await page.getByRole("button", { name: "저장" }).click();

  await page.getByRole("button", { name: "다 먹었어요" }).click();
  await page.getByLabel("먹은 양").fill("90");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("분유수유 90ml");

  await todayList(page).getByRole("button", { name: "분유수유 90ml" }).click();
  await page.getByRole("dialog").getByText("유축수유", { exact: true }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("유축수유 90ml");

  await page.getByRole("link", { name: "날짜별" }).click();
  await expect(page).toHaveURL(`/days/${today()}`);
  await expect(page.getByRole("main")).toContainText("유축수유 총량90ml");
  await expect(page.getByRole("main")).toContainText("분유수유 총량0ml");
});

test("유축은 짠 시각과 양만 적고 수유로 세지 않는다", async ({ page }) => {
  await openForm(page, "유축");
  const sheet = page.getByRole("dialog", { name: "유축 기록" });
  await expect(sheet.getByRole("group", { name: "유축한 시각" })).toBeVisible();
  await expect(sheet.getByText("지금 상태")).toBeHidden();
  await sheet.getByLabel("짠 양").fill("150");
  await sheet.getByRole("button", { name: "저장" }).click();

  await expect(todayList(page)).toContainText("유축 150ml");
  await expect(page.getByRole("banner")).toContainText(
    "아래에서 첫 수유를 기록해 보세요."
  );
  await page.getByRole("link", { name: "날짜별" }).click();
  await expect(page).toHaveURL(`/days/${today()}`);
  await expect(page.getByRole("main")).toContainText("수유0번");
  await expect(page.getByRole("main")).toContainText("유축 총량150ml");
});

test("오전·오후로 입력한 어젯밤 수면을 어제 기록에 남긴다", async ({
  page
}) => {
  const yesterday = shiftDateKey(today(), -1);
  await openForm(page, "수면");
  await page.getByText("깼어요").click();

  for (const [legend, hour, minute] of [
    ["잠든 시각", "9시", "05분"],
    ["깬 시각", "11시", "35분"]
  ]) {
    const field = page.getByRole("group", { name: legend });
    await pickDate(field, yesterday);
    await field.getByRole("button", { name: "시각" }).click();
    for (const [column, option] of [
      ["오전·오후", "오후"],
      ["시", hour],
      ["분", minute]
    ]) {
      await field
        .getByRole("listbox", { name: `${legend} ${column}`, exact: true })
        .getByRole("option", { name: option, exact: true })
        .click();
    }
  }
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto(`/days/${today()}`);
  await page.getByRole("link", { name: "전날" }).click();
  await expect(page.getByRole("main")).toContainText(
    "오후 9:05 ~ 오후 11:35 (2시간 30분)"
  );
});

test("달력에서 미래 날짜를 고를 수 없다", async ({ page }) => {
  const tomorrow = shiftDateKey(today(), 1);
  await openForm(page, "모유수유");
  const field = page.getByRole("group", { name: "먹기 시작한 시각" });
  await field.getByRole("button", { name: "날짜" }).click();

  await expect(field.getByRole("button", { name: "다음 달" })).toBeDisabled();
  if (toMonthKey(tomorrow) === toMonthKey(today())) {
    await expect(
      field.getByRole("button", { name: formatDate(tomorrow) })
    ).toBeDisabled();
  }
});

test("휠을 돌리면 보이는 시각이 그대로 저장된다", async ({ page }) => {
  const yesterday = shiftDateKey(today(), -1);
  await openForm(page, "기저귀");
  await page.getByText("소변", { exact: true }).click();
  const field = page.getByRole("group", { name: "기저귀 간 시각" });
  await pickDate(field, yesterday);
  await field.getByRole("button", { name: "시각" }).click();

  const column = (name: string) =>
    field.getByRole("listbox", { name: `기저귀 간 시각 ${name}`, exact: true });
  for (const name of ["오전·오후", "시", "분"]) {
    await column(name).evaluate((wheel) => wheel.scrollTo({ top: 0 }));
  }
  await expect(field.getByRole("button", { name: "시각" })).toContainText(
    "오전 12:00"
  );
  await column("분").press("ArrowDown");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto(`/days/${yesterday}`);
  await expect(page.getByRole("main")).toContainText("오전 12:01");
});

test("날짜별 화면에서 달력으로 지난달에 바로 간다", async ({ page }) => {
  const target = `${shiftMonthKey(toMonthKey(today()), -1)}-15`;
  await page.goto(`/days/${today()}`);
  await page.getByRole("button", { name: formatDate(today()) }).click();
  await page.getByRole("button", { name: "이전 달" }).click();
  await page.getByRole("button", { name: formatDate(target) }).click();

  await expect(page).toHaveURL(`/days/${target}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    formatDate(target)
  );
  await expect(page.getByRole("button", { name: "이전 달" })).toBeHidden();
});

test("달력에서 연도와 월을 골라 작년 기록으로 간다", async ({ page }) => {
  const thisYear = Number(today().slice(0, 4));
  const target = `${thisYear - 1}-01-15`;
  await page.goto(`/days/${today()}`);
  await page.getByRole("button", { name: formatDate(today()) }).click();
  await page.getByRole("button", { name: "연도와 월 선택" }).click();
  await expect(
    page.getByRole("button", { name: `${thisYear + 1}년` })
  ).toBeHidden();
  await page
    .getByRole("button", { name: `${thisYear - 1}년`, exact: true })
    .click();
  await page.getByRole("button", { name: "1월", exact: true }).click();
  await page.getByRole("button", { name: formatDate(target) }).click();

  await expect(page).toHaveURL(`/days/${target}`);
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
  await openForm(page, "분유수유");
  await page.getByLabel("먹은 양").fill("75");

  await context.setOffline(true);
  await comeBackToApp(page);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "연결하지 못해"
  );
  await expect(page.getByLabel("먹은 양")).toHaveValue("75");

  await context.setOffline(false);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(todayList(page)).toContainText("분유수유 75ml");
});

test("다른 가족이 남긴 기록이 앱으로 돌아오면 보인다", async ({
  page,
  context
}) => {
  const otherPhone = await context.newPage();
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
