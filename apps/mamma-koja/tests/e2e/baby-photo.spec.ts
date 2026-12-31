import type { Page } from "@playwright/test";
import { addBabies, expect, signInAs, test } from "./test";

/** 휴대폰 사진처럼 크고 가로로 긴 PNG. 가운데 정사각형만 초록색이다. */
async function widePhoto(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3600;
    canvas.height = 1200;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#f00";
    context.fillRect(0, 0, 3600, 1200);
    context.fillStyle = "#0f0";
    context.fillRect(1200, 0, 1200, 1200);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  return {
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(base64, "base64")
  };
}

/** 화면에 나온 사진의 크기와 왼쪽 가운데 색 */
function readPhoto(page: Page, name: string) {
  return page
    .getByRole("img", { name: `${name} 사진` })
    .evaluate(async (element) => {
      const image = element as HTMLImageElement;
      await image.decode();
      const canvas = document.createElement("canvas");
      const { naturalWidth: width, naturalHeight: height } = image;
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const [red, green] = context.getImageData(5, height / 2, 1, 1).data;
      return { width, height, isGreen: green! > 200 && red! < 60 };
    });
}

test("설정에서 올린 사진이 홈에 보이고, 바꾸고 지울 수 있다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/settings");
  const photo = page.getByRole("img", { name: "콩이 사진" });
  await expect(page.getByLabel("사진 올리기")).toBeVisible();
  await expect(photo).toBeHidden();

  await page.getByLabel("사진 올리기").setInputFiles(await widePhoto(page));
  await expect(photo).toBeVisible();
  expect(await readPhoto(page, "콩이")).toEqual({
    width: 1024,
    height: 1024,
    isGreen: true
  });
  const firstAddress = await photo.getAttribute("src");

  await page.getByLabel("사진 바꾸기").setInputFiles(await widePhoto(page));
  await expect(photo).not.toHaveAttribute("src", firstAddress!);

  await page.getByRole("link", { name: "홈" }).click();
  await expect(page.getByRole("banner").getByRole("img")).toBeVisible();

  await page.getByRole("link", { name: "설정" }).click();
  await page.getByRole("button", { name: "사진 지우기" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "지우기" })
    .click();
  await expect(page.getByLabel("사진 올리기")).toBeVisible();
  await page.getByRole("link", { name: "홈" }).click();
  await expect(page.getByRole("banner")).toContainText("콩이");
  await expect(photo).toBeHidden();
});

test("아기가 여럿이면 홈에서 고른 아기의 사진만 보인다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이", "팥이"]);
  await page.goto("/settings");
  await page
    .getByRole("form", { name: "팥이 정보" })
    .getByLabel("사진 올리기")
    .setInputFiles(await widePhoto(page));
  await expect(page.getByRole("img", { name: "팥이 사진" })).toBeVisible();

  await page.getByRole("link", { name: "홈" }).click();
  const select = page.getByRole("combobox", { name: "아기 선택" });
  await expect(select).toBeVisible();
  await expect(page.getByRole("img", { name: / 사진$/ })).toBeHidden();
  await select.selectOption({ label: "팥이" });
  await expect(page.getByRole("img", { name: "팥이 사진" })).toBeVisible();
});

test("사진을 누르면 크게 보이고 닫을 수 있다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/settings");
  await page.getByLabel("사진 올리기").setInputFiles(await widePhoto(page));
  const open = page.getByRole("button", { name: "콩이 사진 크게 보기" });
  await expect(open).toBeVisible();
  await page.getByRole("link", { name: "홈" }).click();
  await expect(page.getByRole("banner")).toBeVisible();

  const dialog = page.getByRole("dialog", { name: "콩이 사진" });
  const large = dialog.getByRole("img", { name: "콩이 사진" });
  await expect(dialog).toBeHidden();
  await open.click();
  await expect(large).toBeVisible();
  const { width } = (await large.boundingBox())!;
  expect(width).toBeGreaterThan(page.viewportSize()!.width * 0.8);

  await dialog.getByRole("button", { name: "닫기" }).click();
  await expect(dialog).toBeHidden();
  await open.click();
  await large.click();
  await expect(dialog).toBeHidden();
  await open.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("사진이 아닌 파일은 저장하지 않고 안내한다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/settings");
  await page.getByLabel("사진 올리기").setInputFiles({
    name: "memo.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("메모")
  });
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "사진으로 열 수 없어요"
  );
});

test("로그인하지 않았거나 다른 가족이면 사진 주소를 열 수 없다", async ({
  page,
  context,
  db,
  household,
  baseURL
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/settings");
  await page.getByLabel("사진 올리기").setInputFiles(await widePhoto(page));
  const address = await page
    .getByRole("img", { name: "콩이 사진" })
    .getAttribute("src");
  const allowed = await context.request.get(address!);
  expect(allowed.status()).toBe(200);
  expect(allowed.headers()["cache-control"]).toContain("private");

  await signInAs(db, context, baseURL!, "이웃");
  expect((await context.request.get(address!)).status()).toBe(404);
  await context.clearCookies();
  expect((await context.request.get(address!)).status()).toBe(401);
});
