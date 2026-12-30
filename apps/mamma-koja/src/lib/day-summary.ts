import { dayRange } from "./time";
import type { BabyRecord } from "./api/record-types";

export type DaySummary = {
  feedingCount: number;
  bottleTotalMl: number;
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
    bottleTotalMl: 0,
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
      case "bottle":
        summary.feedingCount += 1;
        summary.bottleTotalMl += record.amountMl;
        break;
      case "diaper":
        if (record.contents !== "poop") summary.peeCount += 1;
        if (record.contents !== "pee") summary.poopCount += 1;
        break;
    }
  }
  return summary;
}
