import { formatClock, formatDate, formatDuration, toDateKey } from "./time";
import type { BabyRecord, RecordKind } from "./api/record-types";

export const KIND_LABEL: Record<RecordKind, string> = {
  breast: "모유수유",
  expressed: "유축수유",
  formula: "분유수유",
  pumping: "유축",
  sleep: "수면",
  diaper: "기저귀"
};

export const CONTENTS_LABEL = {
  pee: "소변",
  poop: "대변",
  both: "소변·대변"
} as const;

export function recordTitle(record: BabyRecord): string {
  switch (record.kind) {
    case "expressed":
    case "formula":
    case "pumping":
      return `${KIND_LABEL[record.kind]} ${record.amountMl}ml`;
    case "diaper":
      return `기저귀 ${CONTENTS_LABEL[record.contents]}`;
    default:
      return KIND_LABEL[record.kind];
  }
}

/** 보고 있는 날짜와 다른 날의 시각에는 날짜를 붙인다. */
function clockOn(epochMs: number, viewedDateKey: string): string {
  const dateKey = toDateKey(epochMs);
  if (dateKey === viewedDateKey) return formatClock(epochMs);
  const monthAndDay = formatDate(dateKey).split(" ").slice(0, 2).join(" ");
  return `${monthAndDay} ${formatClock(epochMs)}`;
}

export function recordTime(record: BabyRecord, viewedDateKey: string): string {
  const start = clockOn(record.startedAt, viewedDateKey);
  if (!("endedAt" in record)) return start;
  if (record.endedAt === null) return `${start}부터`;
  const duration = formatDuration(record.endedAt - record.startedAt);
  return `${start} ~ ${clockOn(record.endedAt, viewedDateKey)} (${duration})`;
}
