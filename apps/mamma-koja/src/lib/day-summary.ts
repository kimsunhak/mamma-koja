import { dayRange } from "./time";
import type { BabyRecord } from "./api/record-types";

export type DaySummary = {
  feedingCount: number;
  expressedMl: number;
  formulaMl: number;
  /** 먹인 양이 아니라 짠 양 */
  pumpedMl: number;
  sleepMs: number;
  peeCount: number;
  poopCount: number;
};

export function summarizeDay(
  records: BabyRecord[],
  dateKey: string,
  now: number
): DaySummary {
  const { start, end } = dayRange(dateKey);
  const summary: DaySummary = {
    feedingCount: 0,
    expressedMl: 0,
    formulaMl: 0,
    pumpedMl: 0,
    sleepMs: 0,
    peeCount: 0,
    poopCount: 0
  };

  for (const record of records) {
    if (record.kind === "sleep") {
      const from = Math.max(record.startedAt, start);
      const to = Math.min(record.endedAt ?? now, end);
      summary.sleepMs += Math.max(0, to - from);
      continue;
    }

    if (record.startedAt < start || record.startedAt >= end) continue;

    switch (record.kind) {
      case "breast":
        summary.feedingCount += 1;
        break;
      case "expressed":
        summary.feedingCount += 1;
        summary.expressedMl += record.amountMl;
        break;
      case "formula":
        summary.feedingCount += 1;
        summary.formulaMl += record.amountMl;
        break;
      case "pumping":
        summary.pumpedMl += record.amountMl;
        break;
      case "diaper":
        if (record.contents !== "poop") summary.peeCount += 1;
        if (record.contents !== "pee") summary.poopCount += 1;
        break;
    }
  }
  return summary;
}
