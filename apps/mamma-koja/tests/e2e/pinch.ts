import type { Locator, Page } from "@playwright/test";

/** 두 손가락 사이를 40px 에서 120px 로 벌린다. */
export async function pinchOut(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const touchPoints = (gap: number) => [
    { x: x - gap / 2, y, id: 0 },
    { x: x + gap / 2, y, id: 1 }
  ];
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", gap?: number) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: gap ? touchPoints(gap) : []
    });
  await send("touchStart", 40);
  for (const gap of [60, 80, 100, 120]) await send("touchMove", gap);
  await send("touchEnd");
}
