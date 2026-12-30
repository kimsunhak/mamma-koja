import { type DaySummary, summarizeDay } from "@/lib/day-summary";
import { toDateKey } from "@/lib/time";
import { getRecordRepository } from "./database-client";
import type { BabyRecord } from "./record-types";

export type DayPageData = {
  today: string;
  records: BabyRecord[];
  summary: DaySummary;
};

export function getDayPageData(dateKey: string): DayPageData {
  const now = Date.now();
  const records = getRecordRepository().listByDay(dateKey);
  return {
    today: toDateKey(now),
    records,
    summary: summarizeDay(records, dateKey, now)
  };
}
