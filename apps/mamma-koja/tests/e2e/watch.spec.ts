import type { APIRequestContext, Page } from "@playwright/test";
import { shiftDateKey, toDateKey } from "../../src/lib/time";
import { addBabies, expect, test } from "./test";

test.beforeEach(async ({ db, household }) => {
  await addBabies(db, household, ["콩이", "팥이"]);
});

async function startPairing(watch: APIRequestContext) {
  const response = await watch.post("/api/watch/pairings");
  expect(response.status()).toBe(201);
  const { code, token } = await response.json();
  return {
    code: code as string,
    headers: { Authorization: `Bearer ${token}` }
  };
}

async function enterCode(page: Page, code: string) {
  await page.getByLabel(/워치에 보이는 숫자/).fill(code);
  await page.getByRole("button", { name: "연결하기" }).click();
}

test("워치를 연결해 기록하고, 연결을 끊으면 막는다", async ({
  page,
  playwright,
  baseURL
}) => {
  // 휴대폰의 로그인 쿠키 없이 열쇠만으로 부르는지 확인한다.
  const watch = await playwright.request.newContext({ baseURL });
  const { code, headers } = await startPairing(watch);
  const status = () => watch.get("/api/watch/status", { headers });
  expect((await status()).status()).toBe(401);

  await page.goto("/settings");
  await enterCode(page, code);
  await expect(page.getByText("워치를 연결했어요.")).toBeVisible();
  const connected = page.getByRole("list", { name: "연결된 워치" });
  await expect(connected.getByRole("listitem")).toHaveCount(1);

  const { babies, selected } = await (await status()).json();
  expect(babies.map(({ name }: { name: string }) => name)).toEqual([
    "콩이",
    "팥이"
  ]);
  expect(selected).toEqual({
    babyId: babies[0].id,
    latest: { feeding: null, sleep: null, diaper: null },
    ongoing: []
  });

  const data = {
    babyId: babies[0].id,
    record: {
      kind: "formula",
      startedAt: Date.now(),
      endedAt: null,
      amountMl: 120
    }
  };
  const created = await watch.post("/api/watch/records", { headers, data });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  const resent = await watch.post("/api/watch/records", { headers, data });
  expect(await resent.json()).toEqual({ id });

  await page.goto("/");
  const ongoing = page.getByRole("list", { name: "진행 중인 기록" });
  await expect(ongoing.getByRole("listitem")).toHaveCount(1);
  const finish = () =>
    watch.post(`/api/watch/records/${id}/finish`, {
      headers,
      data: { amountMl: 90 }
    });
  expect((await finish()).status()).toBe(204);
  expect((await finish()).status()).toBe(409);
  await page.reload();
  await expect(page.getByRole("region", { name: "오늘 기록" })).toContainText(
    "분유수유 90ml"
  );

  const today = toDateKey(Date.now());
  const day = (query: string) =>
    watch.get(`/api/watch/records?babyId=${babies[0].id as number}${query}`, {
      headers
    });
  const { records, ...dates } = await (await day("")).json();
  expect(dates).toEqual({
    date: today,
    previousDate: shiftDateKey(today, -1),
    nextDate: null
  });
  expect(records.map((record: { id: number }) => record.id)).toEqual([id]);
  const yesterday = await day(`&date=${shiftDateKey(today, -1)}`);
  expect(await yesterday.json()).toMatchObject({
    nextDate: today,
    records: []
  });
  expect((await day("&date=2026-02-30")).status()).toBe(400);

  const other = await watch.get(
    `/api/watch/status?babyId=${babies[1].id as number}`,
    { headers }
  );
  expect((await other.json()).selected.babyId).toBe(babies[1].id);

  await page.goto("/settings");
  await connected.getByRole("button", { name: "연결 끊기" }).click();
  await page
    .getByRole("dialog", { name: "워치 연결을 끊을까요?" })
    .getByRole("button", { name: "연결 끊기" })
    .click();
  await expect(connected).toBeHidden();
  expect((await status()).status()).toBe(401);
  expect(
    (await watch.post("/api/watch/records", { headers, data })).status()
  ).toBe(401);
  expect((await day("")).status()).toBe(401);
  await watch.dispose();
});

test("잘못된 요청은 저장하지 않고 이유를 알려준다", async ({
  page,
  request
}) => {
  const { code, headers } = await startPairing(request);
  await page.goto("/settings");
  await enterCode(page, "123");
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("숫자 6자리를 넣어 주세요.");
  await enterCode(page, code === "000000" ? "000001" : "000000");
  await expect(alert).toContainText("맞는 숫자가 없어요.");
  await enterCode(page, code);
  await expect(page.getByText("워치를 연결했어요.")).toBeVisible();

  const send = (data: unknown) =>
    request.post("/api/watch/records", { headers, data });
  const record = { kind: "sleep", startedAt: Date.now(), endedAt: null };
  expect((await send("{")).status()).toBe(400);
  expect((await send({ record })).status()).toBe(400);
  expect((await send({ babyId: 1, record: { kind: "bath" } })).status()).toBe(
    400
  );
  const gone = await send({ babyId: 999, record });
  expect(gone.status()).toBe(409);
  expect((await gone.json()).message).toContain("아기 정보가 바뀌어서");
});
