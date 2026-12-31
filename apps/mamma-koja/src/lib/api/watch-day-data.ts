import { shiftDateKey, toDateKey } from "@/lib/time";
import { getRepositories } from "./database-client";
import type { WatchDay } from "./watch-types";

/** 날짜가 없으면 오늘을 보여준다. */
export async function getWatchDay(
  userId: number,
  babyId: number,
  requestedDate: string | null
): Promise<WatchDay> {
  const today = toDateKey(Date.now());
  const date = requestedDate ?? today;
  return {
    date,
    previousDate: shiftDateKey(date, -1),
    nextDate: date < today ? shiftDateKey(date, 1) : null,
    records: await getRepositories().records.listByDay(userId, babyId, date)
  };
}
