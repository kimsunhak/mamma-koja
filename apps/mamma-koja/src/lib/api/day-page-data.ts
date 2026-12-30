import { type DaySummary, summarizeDay } from "@/lib/day-summary";
import { toDateKey } from "@/lib/time";
import { getBabySelection } from "./baby-selection";
import type { BabySelection } from "./baby-types";
import { getRecordRepository } from "./database-client";
import type { BabyRecord } from "./record-types";

export type DayPageData = {
  today: string;
  babySelection: BabySelection;
  records: BabyRecord[];
  summary: DaySummary;
};

export async function getDayPageData(dateKey: string): Promise<DayPageData> {
  const babySelection = await getBabySelection();
  const now = Date.now();
  const records = getRecordRepository().listByDay(
    babySelection.selected?.id ?? null,
    dateKey
  );
  return {
    today: toDateKey(now),
    babySelection,
    records,
    summary: summarizeDay(records, dateKey, now)
  };
}
