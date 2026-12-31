import type { BabyRecord, LatestRecords } from "./record-types";

/** 워치가 화면에 보여줄 숫자와, 연결된 뒤에 쓸 열쇠 */
export type WatchPairing = { code: string; token: string; expiresAt: number };

export type Watch = { id: number; connectedAt: number };

/** `blocked` 는 여러 번 틀려 잠시 막힌 상태다. */
export type ConnectWatchResult = "connected" | "wrong-code" | "blocked";

export type WatchStatus = {
  babies: { id: number; name: string }[];
  /** 아기 정보를 넣기 전이면 null */
  selected: {
    babyId: number;
    latest: LatestRecords;
    ongoing: BabyRecord[];
  } | null;
};

/** 날짜는 YYYY-MM-DD 다. */
export type WatchDay = {
  date: string;
  previousDate: string;
  /** 오늘이면 null */
  nextDate: string | null;
  records: BabyRecord[];
};
