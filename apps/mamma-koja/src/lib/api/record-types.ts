import type { RecordInput } from "@/lib/record-input";

export const RECORD_KINDS = [
  "breast",
  /** 짜 둔 모유를 먹인 기록 */
  "expressed",
  "formula",
  /** 모유를 짠 기록. 아기가 먹은 것이 아니라서 수유에 넣지 않는다. */
  "pumping",
  "sleep",
  "diaper"
] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export type BabyRecord = RecordInput & { id: number };
/** 시작과 끝이 있는 기록 */
export type PeriodRecord = Extract<BabyRecord, { endedAt: number | null }>;

export type LatestRecords = {
  feeding: BabyRecord | null;
  sleep: BabyRecord | null;
  diaper: BabyRecord | null;
};
