import type { Page } from "@playwright/test";
import { createFamilyRepository } from "../../src/lib/api/families";
import { KAKAO_USER_WITHOUT_EMAIL } from "./servers";
import { addBabies, expect, signInAs, test, useKakaoAs } from "./test";

function memberList(page: Page) {
  return page.getByRole("list", { name: "콩이네 구성원" });
}

test("첫 가족을 만들고, 초대받은 가족이 같은 기록을 본다", async ({
  page,
  db,
  browser,
  baseURL
}) => {
  const token = await createFamilyRepository(db).issueFirstFamilyInvite(
    Date.now()
  );
  await useKakaoAs(page.context(), baseURL!, "엄마");
  await page.goto(`/invite/${token}`);
  await page.getByRole("link", { name: "카카오로 로그인" }).click();
  await expect(page.getByText("엄마 님으로 로그인했어요.")).toBeVisible();
  await page.getByLabel("가족 이름").fill("콩이네");
  await page.getByRole("button", { name: "가족 만들기" }).click();

  await expect(page).toHaveURL("/settings");
  await page.getByLabel("이름").fill("콩이");
  await page.getByRole("button", { name: "생년월일" }).click();
  await page.getByRole("button", { name: "오늘", exact: true }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("아기를 추가했어요.")).toBeVisible();
  await expect(page.getByText("엄마@example.com")).toBeVisible();
  await page.getByRole("button", { name: "가족 초대 링크 만들기" }).click();
  const link = await page.getByLabel("초대 링크", { exact: true }).inputValue();
  await page.goto("/");
  await page.getByRole("button", { name: "수면" }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  const dadContext = await browser.newContext({ baseURL });
  await useKakaoAs(dadContext, baseURL!, "아빠");
  const dad = await dadContext.newPage();
  await dad.goto(link);
  await expect(dad.getByRole("heading")).toHaveText("콩이네 초대");
  await dad.getByRole("link", { name: "카카오로 로그인" }).click();
  await dad.getByRole("button", { name: "가족으로 들어가기" }).click();
  await expect(dad.getByRole("list", { name: "진행 중인 기록" })).toContainText(
    "자는 중"
  );
  await dadContext.close();
});

test("초대받지 않은 사람은 들어올 수 없고 저장되지 않는다", async ({
  page,
  db,
  baseURL
}) => {
  for (const url of ["/", "/settings", "/days/2026-12-29"]) {
    await page.goto(url);
    await expect(page).toHaveURL("/login");
  }
  await useKakaoAs(page.context(), baseURL!, "모르는 사람");
  await page.getByRole("link", { name: "카카오로 로그인" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "초대받은 가족만"
  );
  expect((await db.query("SELECT 1 FROM users")).rows).toEqual([]);

  await page.goto("/invite/wrong-token");
  await expect(page.getByRole("heading")).toHaveText(
    "쓸 수 없는 초대 링크예요"
  );
});

test("이메일이 없으면 저장하지 않고 이유를 안내한다", async ({
  page,
  db,
  baseURL
}) => {
  const token = await createFamilyRepository(db).issueFirstFamilyInvite(
    Date.now()
  );
  await useKakaoAs(page.context(), baseURL!, KAKAO_USER_WITHOUT_EMAIL);
  await page.goto(`/invite/${token}`);
  await page.getByRole("link", { name: "카카오로 로그인" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "이메일이 있어야 로그인할 수 있어요."
  );
  expect((await db.query("SELECT 1 FROM users")).rows).toEqual([]);
});

test("카카오에서 취소하면 다시 시도하게 안내한다", async ({ page, db }) => {
  expect(db).toBeDefined();
  await page.goto("/login");
  await page.getByRole("link", { name: "카카오로 로그인" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "로그인을 마치지 못했어요"
  );
});

test("이미 들어온 가족은 초대 링크를 다시 열어도 바로 첫 화면을 본다", async ({
  db,
  household,
  browser,
  baseURL
}) => {
  const families = createFamilyRepository(db);
  const invite = () =>
    families.issueMemberInvite(
      household.adminId,
      household.familyId,
      Date.now()
    );
  const token = await invite();
  const dadContext = await browser.newContext({ baseURL });
  await signInAs(db, dadContext, baseURL!, "아빠");
  const dad = await dadContext.newPage();
  await dad.goto(`/invite/${token}`);
  await dad.getByRole("button", { name: "가족으로 들어가기" }).click();
  await expect(dad).toHaveURL("/");

  await dad.goto(`/invite/${token}`);
  await expect(dad).toHaveURL("/");

  // 새 링크를 만들면 전에 저장해 둔 링크는 쓸 수 없게 된다.
  await invite();
  await dad.goto(`/invite/${token}`);
  await expect(dad).toHaveURL("/");
  await dadContext.close();

  const strangerContext = await browser.newContext({ baseURL });
  await signInAs(db, strangerContext, baseURL!, "옆집");
  const stranger = await strangerContext.newPage();
  await stranger.goto(`/invite/${token}`);
  await expect(stranger.getByRole("heading")).toHaveText(
    "쓸 수 없는 초대 링크예요"
  );
  await strangerContext.close();
});

test("관리자가 권한을 바꾸고 구성원을 내보낸다", async ({
  page,
  db,
  household,
  browser,
  baseURL
}) => {
  await addBabies(db, household, ["콩이", "팥이"]);
  const families = createFamilyRepository(db);
  const token = await families.issueMemberInvite(
    household.adminId,
    household.familyId,
    Date.now()
  );
  const grandmaContext = await browser.newContext({ baseURL });
  const grandmaId = await signInAs(db, grandmaContext, baseURL!, "할머니");
  await families.join(grandmaId, token!, Date.now());
  const grandma = await grandmaContext.newPage();
  await grandma.goto("/settings");
  await expect(memberList(grandma)).toContainText("할머니 (나)");
  for (const name of ["가족 초대 링크 만들기", "내보내기", "지우기"]) {
    await expect(grandma.getByRole("button", { name })).toBeHidden();
  }

  await page.goto("/settings");
  const row = memberList(page).getByRole("listitem").filter({
    hasText: "할머니"
  });
  await row.getByRole("button", { name: "관리자로 변경" }).click();
  await expect(row).toContainText("관리자");
  await grandma.reload();
  await expect(
    grandma.getByRole("button", { name: "가족 초대 링크 만들기" })
  ).toBeVisible();

  await page.getByRole("button", { name: "가족 초대 링크 만들기" }).click();
  const link = page.getByLabel("초대 링크");
  await expect(link).toHaveValue(/\/invite\//);
  const address = await link.inputValue();

  await row.getByRole("button", { name: "내보내기" }).click();
  await page
    .getByRole("dialog", { name: "할머니 님을 내보낼까요?" })
    .getByRole("button", { name: "내보내기" })
    .click();
  await expect(memberList(page)).not.toContainText("할머니");
  await grandma.goto("/");
  await expect(grandma.getByRole("banner")).toContainText(
    "들어간 가족이 없어요"
  );

  await expect(link).toBeHidden();
  await grandma.goto(address);
  await expect(grandma.getByText("쓸 수 없는 초대 링크예요")).toBeVisible();
  await grandmaContext.close();
});

test("자기 설명은 직접 쓰고, 관리자는 모두의 설명을 고친다", async ({
  page,
  db,
  household,
  browser,
  baseURL
}) => {
  const families = createFamilyRepository(db);
  const token = await families.issueMemberInvite(
    household.adminId,
    household.familyId,
    Date.now()
  );
  const grandmaContext = await browser.newContext({ baseURL });
  const grandmaId = await signInAs(db, grandmaContext, baseURL!, "들꽃");
  await families.join(grandmaId, token!, Date.now());
  const grandma = await grandmaContext.newPage();
  await grandma.goto("/settings");
  const rowOf = (target: Page, nickname: string) =>
    memberList(target).getByRole("listitem").filter({ hasText: nickname });

  await expect(
    rowOf(grandma, "엄마").getByRole("button", { name: "설명 쓰기" })
  ).toBeHidden();
  const mine = rowOf(grandma, "들꽃");
  await mine.getByRole("button", { name: "설명 쓰기" }).click();
  await expect(mine.getByLabel("들꽃 님은 누구인가요?")).toBeFocused();
  await mine.getByLabel("들꽃 님은 누구인가요?").fill("외할머니");
  await mine.getByRole("button", { name: "저장" }).click();
  await expect(mine).toContainText("외할머니 · 구성원");
  await expect(mine.getByRole("textbox")).toBeHidden();
  await grandmaContext.close();

  await page.goto("/settings");
  const row = rowOf(page, "들꽃");
  await expect(row).toContainText("외할머니 · 구성원");
  await row.getByRole("button", { name: "설명 고치기" }).click();
  await row.getByRole("textbox").fill("모르는 사람");
  await row.getByRole("button", { name: "취소" }).click();
  await expect(row).toContainText("외할머니 · 구성원");
  await row.getByRole("button", { name: "설명 고치기" }).click();
  await expect(row.getByRole("textbox")).toHaveValue("외할머니");
  await row.getByRole("textbox").fill("");
  await row.getByRole("button", { name: "저장" }).click();
  await expect(row.getByRole("button", { name: "설명 쓰기" })).toBeVisible();
  await expect(row).not.toContainText("외할머니");
});

test("여러 가족에 들어간 사람은 가족별로 묶인 아기를 고른다", async ({
  page,
  db,
  household,
  browser,
  baseURL
}) => {
  await addBabies(db, household, ["콩이"]);
  const families = createFamilyRepository(db);
  const otherContext = await browser.newContext({ baseURL });
  const otherId = await signInAs(db, otherContext, baseURL!, "이모");
  await otherContext.close();
  const familyToken = await families.issueFamilyInvite(
    household.adminId,
    Date.now()
  );
  const otherFamilyId = await families.create(
    otherId,
    familyToken!,
    "딸기네",
    Date.now()
  );
  const other = { adminId: otherId, familyId: otherFamilyId! };
  await addBabies(db, other, ["딸기"]);

  await page.goto("/");
  await expect(page.getByRole("combobox")).toBeHidden();
  await expect(page.getByRole("banner")).not.toContainText("딸기");

  const token = await families.issueMemberInvite(
    other.adminId,
    other.familyId,
    Date.now()
  );
  await page.goto(`/invite/${token}`);
  await page.getByRole("button", { name: "가족으로 들어가기" }).click();
  await expect(page).toHaveURL("/");
  const select = page.getByRole("combobox", { name: "아기 선택" });
  await expect(select.locator("optgroup[label=딸기네]")).toContainText("딸기");
  await select.selectOption({ label: "딸기" });
  await expect(select).toBeEnabled();
  await expect(select.locator("option:checked")).toHaveText("딸기");
});

test("로그아웃하면 다시 로그인해야 한다", async ({ page, household }) => {
  expect(household.familyId).toBeTruthy();
  await page.goto("/settings");
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});
