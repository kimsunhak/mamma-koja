"use client";

import { finishRecord } from "./record-actions";
import { recordTime } from "@/lib/record-text";
import type { PeriodRecord } from "@/lib/api/record-types";
import { toDateKey } from "@/lib/time";
import { Elapsed } from "./elapsed";
import { KindBadge } from "./kind-icon";
import { useOpenSheet } from "./record-sheet";
import { useServerAction } from "../use-server-action";

export function OngoingCard({
  record,
  renderedAt
}: {
  record: PeriodRecord;
  renderedAt: number;
}) {
  const openSheet = useOpenSheet();
  const { pending, error, run } = useServerAction();
  const sleeping = record.kind === "sleep";

  function finish() {
    // 분유는 남긴 양을 빼고 실제 먹은 양을 확인해야 끝낼 수 있다.
    if (record.kind === "bottle") {
      openSheet({ kind: record.kind, record, finishing: true });
    } else {
      run(() => finishRecord(record.id));
    }
  }

  return (
    <li className="rounded-3xl bg-surface p-4 shadow-card">
      <div className="flex items-center gap-3">
        <KindBadge kind={record.kind} />
        <div className="min-w-0 flex-1">
          <p className="font-extrabold text-lg">
            {sleeping ? "자는 중" : "먹는 중"}{" "}
            <Elapsed since={record.startedAt} renderedAt={renderedAt} />
          </p>
          <p className="mt-1 text-muted text-sm">
            {recordTime(record, toDateKey(renderedAt))}
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={finish}
          className="h-12 shrink-0 rounded-2xl bg-accent px-4 font-bold text-on-accent disabled:opacity-60"
        >
          {sleeping ? "깼어요" : "다 먹었어요"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-danger text-sm">
          {error}
        </p>
      )}
    </li>
  );
}
