import { expect, it } from "vitest";
import { groupByMonth } from "./album-months";

it("한국 시간의 달로 묶고 받은 순서를 지킨다", () => {
  const photos = [
    "2027-01-01T00:00:00+09:00",
    "2026-12-31T23:59:59+09:00",
    "2026-12-01T00:00:00+09:00"
  ].map((time) => ({ takenAt: Date.parse(time) }));
  expect(groupByMonth(photos)).toEqual([
    { monthKey: "2027-01", photos: [photos[0]] },
    { monthKey: "2026-12", photos: [photos[1], photos[2]] }
  ]);
  expect(groupByMonth([])).toEqual([]);
});
