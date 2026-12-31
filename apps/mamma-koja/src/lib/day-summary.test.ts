import { describe, expect, it } from "vitest";
import { MINUTE_MS } from "./time";
import type { BabyRecord } from "./api/record-types";
import { summarizeDay } from "./day-summary";

const at = (iso: string) => Date.parse(`${iso}:00+09:00`);
const HOUR_MS = 60 * MINUTE_MS;
const now = at("2026-12-29T15:00");

describe("하루 합계", () => {
  it("수유 횟수, 먹은 양과 짠 양, 기저귀 횟수를 센다", () => {
    const records: BabyRecord[] = [
      {
        id: 1,
        kind: "breast",
        startedAt: at("2026-12-29T03:00"),
        endedAt: null
      },
      {
        id: 2,
        kind: "formula",
        startedAt: at("2026-12-29T06:00"),
        endedAt: at("2026-12-29T06:20"),
        amountMl: 120
      },
      {
        id: 3,
        kind: "expressed",
        startedAt: at("2026-12-29T09:00"),
        endedAt: at("2026-12-29T09:20"),
        amountMl: 80
      },
      {
        id: 4,
        kind: "diaper",
        startedAt: at("2026-12-29T07:00"),
        contents: "pee"
      },
      {
        id: 5,
        kind: "diaper",
        startedAt: at("2026-12-29T08:00"),
        contents: "poop"
      },
      {
        id: 6,
        kind: "diaper",
        startedAt: at("2026-12-29T10:00"),
        contents: "both"
      },
      {
        id: 7,
        kind: "pumping",
        startedAt: at("2026-12-29T11:00"),
        amountMl: 150
      }
    ];

    expect(summarizeDay(records, "2026-12-29", now)).toEqual({
      feedingCount: 3,
      expressedMl: 80,
      formulaMl: 120,
      pumpedMl: 150,
      sleepMs: 0,
      peeCount: 2,
      poopCount: 2
    });
  });

  it("자정을 넘긴 수면은 날짜별로 나눈다", () => {
    const night: BabyRecord = {
      id: 1,
      kind: "sleep",
      startedAt: at("2026-12-28T22:00"),
      endedAt: at("2026-12-29T03:00")
    };
    expect(summarizeDay([night], "2026-12-28", now).sleepMs).toBe(2 * HOUR_MS);
    expect(summarizeDay([night], "2026-12-29", now).sleepMs).toBe(3 * HOUR_MS);
  });

  it("자는 중이면 지금까지 잔 시간만 더한다", () => {
    const nap: BabyRecord = {
      id: 1,
      kind: "sleep",
      startedAt: at("2026-12-29T14:00"),
      endedAt: null
    };
    expect(summarizeDay([nap], "2026-12-29", now).sleepMs).toBe(HOUR_MS);
  });

  it("자정을 넘긴 수유는 시작한 날에만 센다", () => {
    const feeding: BabyRecord = {
      id: 1,
      kind: "breast",
      startedAt: at("2026-12-28T23:50"),
      endedAt: at("2026-12-29T00:10")
    };
    expect(summarizeDay([feeding], "2026-12-28", now).feedingCount).toBe(1);
    expect(summarizeDay([feeding], "2026-12-29", now).feedingCount).toBe(0);
  });
});
