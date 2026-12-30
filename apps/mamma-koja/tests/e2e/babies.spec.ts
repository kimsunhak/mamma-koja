import type { Page } from "@playwright/test";
import { addBabies, expect, test } from "./test";

test.beforeEach(async ({ db, household }) => {
  await addBabies(db, household, ["콩이", "팥이"]);
});

function babyForm(page: Page, name: string) {
  return page.getByRole("form", { name: `${name} 정보` });
}

function babySelect(page: Page) {
  return page.getByRole("combobox", { name: "아기 선택" });
}

function todayList(page: Page) {
  return page.getByRole("region", { name: "오늘 기록" });
}

async function selectBaby(page: Page, name: string) {
  await babySelect(page).selectOption({ label: name });
  await expect(babySelect(page)).toBeEnabled();
}

async function recordDiaper(page: Page, contents: "소변" | "대변") {
  await page
    .getByRole("region", { name: "기록하기" })
    .getByRole("button", { name: "기저귀" })
    .click();
  await page.getByText(contents, { exact: true }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("고른 아기의 기록만 보이고 그 아기의 것으로 저장된다", async ({
  page
}) => {
  await page.goto("/");
  await expect(babySelect(page).locator("option:checked")).toHaveText("콩이");
  await recordDiaper(page, "소변");
  await expect(todayList(page)).toContainText("기저귀 소변");

  await selectBaby(page, "팥이");
  await expect(todayList(page)).toContainText("아직 기록이 없어요");
  await page
    .getByRole("region", { name: "기록하기" })
    .getByRole("button", { name: "수면" })
    .click();
  await expect(
    page.getByRole("heading", { name: "팥이 · 수면 기록" })
  ).toBeVisible();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(
    page.getByRole("list", { name: "진행 중인 기록" })
  ).toContainText("자는 중");

  await page.getByRole("link", { name: "날짜별" }).click();
  await expect(page).toHaveURL(/\/days\//);
  await expect(babySelect(page).locator("option:checked")).toHaveText("팥이");
  const dayRecords = page.getByRole("region", {
    name: "기록",
    exact: true
  });
  await expect(dayRecords).toContainText("수면");
  await selectBaby(page, "콩이");
  await expect(dayRecords).toContainText("기저귀 소변");
  await expect(dayRecords).not.toContainText("수면");
});

test("고른 아기는 휴대폰마다 따로 기억한다", async ({
  page,
  context,
  browser,
  baseURL
}) => {
  await page.goto("/");
  await selectBaby(page, "팥이");
  await page.reload();
  await expect(babySelect(page).locator("option:checked")).toHaveText("팥이");

  const session = (await context.cookies()).filter(
    (cookie) => cookie.name === "session"
  );
  const otherContext = await browser.newContext({ baseURL });
  await otherContext.addCookies(session);
  const otherPhone = await otherContext.newPage();
  await otherPhone.goto("/");
  await expect(babySelect(otherPhone).locator("option:checked")).toHaveText(
    "콩이"
  );
  await otherPhone.close();
});

test("확인 상자에서 지우기를 눌러야 아기와 기록이 지워진다", async ({
  page
}) => {
  await page.goto("/");
  await selectBaby(page, "팥이");
  await recordDiaper(page, "대변");

  await page.getByRole("link", { name: "설정" }).click();
  const dialog = page.getByRole("dialog", { name: "팥이 정보를 지울까요?" });
  await babyForm(page, "팥이").getByRole("button", { name: "지우기" }).click();
  await expect(dialog).toContainText("기록 1개도 함께 지워져요.");
  await dialog.getByRole("button", { name: "취소" }).click();
  await expect(dialog).toBeHidden();
  await expect(babyForm(page, "팥이")).toBeVisible();

  await babyForm(page, "팥이").getByRole("button", { name: "지우기" }).click();
  await dialog.getByRole("button", { name: "지우기" }).click();
  await expect(babyForm(page, "팥이")).toBeHidden();
  // 마지막 한 명은 지울 수 없다.
  await expect(page.getByRole("button", { name: "지우기" })).toBeHidden();

  await page.getByRole("link", { name: "홈" }).click();
  await expect(page.getByRole("banner")).toContainText("콩이");
  await expect(todayList(page)).toContainText("아직 기록이 없어요");
});

test("다른 기기에서 지운 아기에게는 기록하지 않고 안내한다", async ({
  page,
  context
}) => {
  await page.goto("/");
  await selectBaby(page, "팥이");
  await page
    .getByRole("region", { name: "기록하기" })
    .getByRole("button", { name: "수면" })
    .click();

  const otherPhone = await context.newPage();
  await otherPhone.goto("/settings");
  await babyForm(otherPhone, "팥이")
    .getByRole("button", { name: "지우기" })
    .click();
  await otherPhone
    .getByRole("dialog")
    .getByRole("button", { name: "지우기" })
    .click();
  await expect(babyForm(otherPhone, "팥이")).toBeHidden();
  await otherPhone.close();

  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "다른 기기에서 아기 정보를 바꿔서"
  );
});
