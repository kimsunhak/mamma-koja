import { toDateKey } from "@/lib/time";
import { getBabySelection } from "./baby-selection";
import type { BabySelection } from "./baby-types";
import { getRecordRepository } from "./database-client";
import type { BabyRecord, LatestRecords, PeriodRecord } from "./record-types";

export type HomePageData = {
  /** 한 화면의 경과 시간과 날짜가 어긋나지 않도록 함께 쓰는 조회 시각 */
  now: number;
  babySelection: BabySelection;
  latest: LatestRecords;
  ongoing: PeriodRecord[];
  todayRecords: BabyRecord[];
};

function isOngoing(record: BabyRecord): record is PeriodRecord {
  return record.kind !== "diaper" && record.endedAt === null;
}

export async function getHomePageData(): Promise<HomePageData> {
  const babySelection = await getBabySelection();
  const owner = babySelection.selected?.id ?? null;
  const now = Date.now();
  const repository = getRecordRepository();
  return {
    now,
    babySelection,
    latest: repository.latest(owner),
    ongoing: repository.listOngoing(owner).filter(isOngoing),
    todayRecords: repository.listByDay(owner, toDateKey(now))
  };
}
