import { type DaySummary, summarizeDay } from "@/lib/day-summary";
import { toDateKey } from "@/lib/time";
import { getBabySelection } from "./baby-selection";
import type { BabySelection } from "./baby-types";
import { getRepositories } from "./database-client";
import type { BabyRecord } from "./record-types";
import { requireViewer } from "./viewer";

export type DayPageData = {
  today: string;
  babySelection: BabySelection;
  records: BabyRecord[];
  summary: DaySummary;
};

export async function getDayPageData(dateKey: string): Promise<DayPageData> {
  const viewer = await requireViewer();
  const babySelection = await getBabySelection(viewer.id);
  const now = Date.now();
  const { selected } = babySelection;
  const repositories = await getRepositories();
  const records = selected
    ? await repositories.records.listByDay(viewer.id, selected.id, dateKey)
    : [];
  return {
    today: toDateKey(now),
    babySelection,
    records,
    summary: summarizeDay(records, dateKey, now)
  };
}
