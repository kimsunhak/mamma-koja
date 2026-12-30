import { toDateKey } from "@/lib/time";
import { getBabySelection } from "./baby-selection";
import type { BabySelection } from "./baby-types";
import { getRepositories } from "./database-client";
import type { BabyRecord, LatestRecords, PeriodRecord } from "./record-types";
import { requireViewer } from "./viewer";

export type HomePageData = {
  /** 한 화면의 경과 시간과 날짜가 어긋나지 않도록 함께 쓰는 조회 시각 */
  now: number;
  babySelection: BabySelection;
  /** 아기 정보를 넣기 전이면 null */
  records: {
    latest: LatestRecords;
    ongoing: PeriodRecord[];
    today: BabyRecord[];
  } | null;
};

function isOngoing(record: BabyRecord): record is PeriodRecord {
  return record.kind !== "diaper" && record.endedAt === null;
}

export async function getHomePageData(): Promise<HomePageData> {
  const viewer = await requireViewer();
  const babySelection = await getBabySelection(viewer.id);
  const now = Date.now();
  const { selected } = babySelection;
  if (!selected) return { now, babySelection, records: null };

  const { records } = await getRepositories();
  const [latest, ongoing, today] = await Promise.all([
    records.latest(viewer.id, selected.id),
    records.listOngoing(viewer.id, selected.id),
    records.listByDay(viewer.id, selected.id, toDateKey(now))
  ]);
  return {
    now,
    babySelection,
    records: { latest, ongoing: ongoing.filter(isOngoing), today }
  };
}
