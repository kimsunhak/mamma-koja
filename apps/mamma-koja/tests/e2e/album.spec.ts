import type { Page } from "@playwright/test";
import { pinchOut } from "./pinch";
import { addBabies, expect, signInAs, test } from "./test";

/** 촬영 시각(`YYYY:MM:DD HH:MM:SS`)이 적힌 세로 사진 */
async function photoTakenAt(page: Page, takenAt: string) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1800;
    canvas.height = 2400;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#0a0";
    context.fillRect(0, 0, 1800, 2400);
    return canvas.toDataURL("image/jpeg").split(",")[1]!;
  });
  const jpeg = Buffer.from(base64, "base64");

  const exif = Buffer.alloc(74);
  exif.writeUInt16BE(0xffe1, 0);
  exif.writeUInt16BE(72, 2);
  exif.write("Exif\0\0MM", 4, "latin1");
  exif.writeUInt16BE(42, 12);
  exif.writeUInt32BE(8, 14);
  const writeEntry = (at: number, tag: number, type: number, value: number) => {
    exif.writeUInt16BE(1, at);
    exif.writeUInt16BE(tag, at + 2);
    exif.writeUInt16BE(type, at + 4);
    exif.writeUInt32BE(type === 2 ? 20 : 1, at + 6);
    exif.writeUInt32BE(value, at + 10);
  };
  writeEntry(18, 0x8769, 4, 26);
  writeEntry(36, 0x9003, 2, 44);
  exif.write(takenAt, 54, "latin1");
  return {
    name: "photo.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)])
  };
}

test("여러 장을 올리면 찍은 달끼리 모이고, 크게 보고 지울 수 있다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/");
  await page.getByRole("link", { name: "앨범" }).click();
  await expect(page.getByText("아직 올린 사진이 없어요.")).toBeVisible();

  await page
    .getByLabel("사진 올리기")
    .setInputFiles([
      await photoTakenAt(page, "2026:11:20 09:00:00"),
      { name: "memo.txt", mimeType: "text/plain", buffer: Buffer.from("메모") },
      await photoTakenAt(page, "2026:12:03 23:30:00"),
      await photoTakenAt(page, "2026:12:25 08:00:00")
    ]);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "사진 4장 중 1장을 올리지 못했어요. 이 파일은 사진으로 열 수 없어요."
  );
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "2026년 12월",
    "2026년 11월"
  ]);
  const december = page.getByRole("region", { name: "2026년 12월" });
  const photos = december.getByRole("button");
  await expect(photos).toHaveCount(2);
  await expect(photos.first()).toHaveAccessibleName(
    "2026년 12월 25일 사진 크게 보기"
  );

  await photos.last().click();
  const viewer = page.getByRole("dialog", { name: "2026년 12월 3일 사진" });
  const large = viewer.getByRole("img");
  const size = () =>
    large.evaluate(async (element) => {
      const image = element as HTMLImageElement;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    });
  expect(await size()).toEqual([1200, 1600]);
  const { width } = (await large.boundingBox())!;
  await pinchOut(page, large);
  await expect
    .poll(async () => (await large.boundingBox())!.width / width)
    .toBeCloseTo(3, 1);

  await viewer.getByRole("button", { name: "지우기" }).click();
  const confirm = page.getByRole("dialog", { name: "이 사진을 지울까요?" });
  await confirm.getByRole("button", { name: "취소" }).click();
  await expect(viewer).toBeVisible();
  await viewer.getByRole("button", { name: "지우기" }).click();
  await confirm.getByRole("button", { name: "지우기" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(photos).toHaveCount(1);
});

test("60장이 넘으면 더 보기를 눌러 이어서 본다", async ({
  page,
  db,
  household
}) => {
  await addBabies(db, household, ["콩이"]);
  await db.query(
    `INSERT INTO album_photos (id, baby_id, taken_at)
     SELECT 'photo-' || n, (SELECT id FROM babies), 1798000000000 + n
     FROM generate_series(1, 61) n`
  );
  // 목록만 넣어서 사진 파일은 없다.
  await page.route("**/api/album-photos/**", (route) => route.abort());
  await page.goto("/album");
  const photos = page.getByRole("button", { name: /사진 크게 보기$/ });
  await expect(photos).toHaveCount(60);
  await page.getByRole("link", { name: "더 보기" }).click();
  await expect(photos).toHaveCount(61);
  await expect(page.getByRole("link", { name: "더 보기" })).toBeHidden();
});

test("고른 아기의 사진만 보이고, 아기를 지우면 사진 파일도 지운다", async ({
  page,
  db,
  storageUrl,
  household
}) => {
  await addBabies(db, household, ["콩이", "팥이"]);
  const { rows } = await db.query<{ id: number }>(
    "SELECT id FROM babies WHERE name = '콩이'"
  );
  const storedFiles = async () => {
    const response = await fetch(`${storageUrl}/storage/v1/object/list/album`, {
      method: "POST",
      body: JSON.stringify({ prefix: String(rows[0]!.id), limit: 100 })
    });
    return ((await response.json()) as unknown[]).length;
  };
  const filesBefore = await storedFiles();

  await page.goto("/album");
  const photos = page.getByRole("button", { name: /사진 크게 보기$/ });
  await page
    .getByLabel("사진 올리기")
    .setInputFiles(await photoTakenAt(page, "2026:12:25 08:00:00"));
  await expect(photos).toHaveCount(1);
  expect(await storedFiles()).toBe(filesBefore + 2);
  await page
    .getByRole("combobox", { name: "아기 선택" })
    .selectOption({ label: "팥이" });
  await expect(photos).toHaveCount(0);

  await page.getByRole("link", { name: "설정" }).click();
  await page
    .getByRole("form", { name: "콩이 정보" })
    .getByRole("button", { name: "지우기", exact: true })
    .click();
  const confirm = page.getByRole("dialog");
  await expect(confirm).toContainText("앨범 사진 1장도 함께 지워져요.");
  await confirm.getByRole("button", { name: "지우기" }).click();
  await expect(confirm).toBeHidden();
  await expect.poll(storedFiles).toBe(0);
});

test("로그인하지 않았거나 다른 가족이면 앨범 사진 주소를 열 수 없다", async ({
  page,
  context,
  db,
  household,
  baseURL
}) => {
  await addBabies(db, household, ["콩이"]);
  await page.goto("/album");
  await page
    .getByLabel("사진 올리기")
    .setInputFiles(await photoTakenAt(page, "2026:12:25 08:00:00"));
  const thumbnail = await page
    .getByRole("button", { name: /사진 크게 보기$/ })
    .locator("img")
    .getAttribute("src");
  const addresses = [thumbnail!, thumbnail!.replace("thumbnail", "large")];
  const statuses = () =>
    Promise.all(
      addresses.map(async (address) =>
        (await context.request.get(address)).status()
      )
    );
  expect(await statuses()).toEqual([200, 200]);
  await signInAs(db, context, baseURL!, "이웃");
  expect(await statuses()).toEqual([404, 404]);
  await context.clearCookies();
  expect(await statuses()).toEqual([401, 401]);
});
