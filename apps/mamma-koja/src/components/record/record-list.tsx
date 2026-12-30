"use client";

import { recordTime, recordTitle } from "@/lib/record-text";
import type { BabyRecord } from "@/lib/api/record-types";
import { KindBadge } from "./kind-icon";
import { useOpenSheet } from "./record-sheet";

export function RecordList({
  records,
  dateKey,
  emptyMessage
}: {
  records: BabyRecord[];
  dateKey: string;
  emptyMessage: string;
}) {
  const openSheet = useOpenSheet();

  if (records.length === 0) {
    return (
      <p className="rounded-3xl bg-surface p-6 text-center text-muted shadow-card">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
      {records.map((record) => (
        <li key={record.id}>
          <button
            type="button"
            onClick={() =>
              openSheet({ kind: record.kind, record, finishing: false })
            }
            className="flex w-full items-center gap-3 p-4 text-left active:bg-page"
          >
            <KindBadge kind={record.kind} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{recordTitle(record)}</span>
              <span className="mt-1 block text-muted text-sm tabular-nums">
                {recordTime(record, dateKey)}
              </span>
            </span>
            <span className="text-muted text-sm">고치기</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
