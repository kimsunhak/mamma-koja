import { toDateKey } from "@/lib/time";
import type { BabyProfile } from "./baby-profile-types";
import {
  getBabyProfileRepository,
  getRecordRepository
} from "./database-client";
import type { BabyRecord, LatestRecords, PeriodRecord } from "./record-types";

export type HomePageData = {
  /** 한 화면의 경과 시간과 날짜가 어긋나지 않도록 함께 쓰는 조회 시각 */
  now: number;
  babyProfile: BabyProfile | null;
  latest: LatestRecords;
  ongoing: PeriodRecord[];
  todayRecords: BabyRecord[];
};

function isOngoing(record: BabyRecord): record is PeriodRecord {
  return record.kind !== "diaper" && record.endedAt === null;
}

export function getHomePageData(): HomePageData {
  const now = Date.now();
  const repository = getRecordRepository();
  return {
    now,
    babyProfile: getBabyProfileRepository().find(),
    latest: repository.latest(),
    ongoing: repository.listOngoing().filter(isOngoing),
    todayRecords: repository.listByDay(toDateKey(now))
  };
}
