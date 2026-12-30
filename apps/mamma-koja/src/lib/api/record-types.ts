import type { RecordInput } from "@/lib/record-input";

export const RECORD_KINDS = ["breast", "bottle", "sleep", "diaper"] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export type BabyRecord = RecordInput & { id: number };
export type PeriodRecord = Exclude<BabyRecord, { kind: "diaper" }>;

export type LatestRecords = {
  feeding: BabyRecord | null;
  sleep: BabyRecord | null;
  diaper: BabyRecord | null;
};
