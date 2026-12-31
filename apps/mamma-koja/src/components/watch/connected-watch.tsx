"use client";

import { useState } from "react";
import type { Watch } from "@/lib/api/watch-types";
import { formatDateWithYear, toDateKey } from "@/lib/time";
import { ConfirmDialog } from "../confirm-dialog";
import { disconnectWatch } from "./watch-actions";

export function ConnectedWatch({ watch }: { watch: Watch }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="font-bold">애플워치</p>
        <p className="mt-1 text-muted text-sm">
          {formatDateWithYear(toDateKey(watch.connectedAt))}에 연결
        </p>
      </div>
      <button
        type="button"
        className="h-11 shrink-0 rounded-xl bg-danger-tint px-3 font-bold text-danger text-sm"
        onClick={() => setConfirming(true)}
      >
        연결 끊기
      </button>
      {confirming && (
        <ConfirmDialog
          title="워치 연결을 끊을까요?"
          description="그 워치에서는 더는 기록을 보거나 남길 수 없어요. 남긴 기록은 그대로 있어요."
          confirmLabel="연결 끊기"
          onConfirm={() => disconnectWatch(watch.id)}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  );
}
