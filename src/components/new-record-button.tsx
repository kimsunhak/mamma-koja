"use client";

import { KIND_LABEL } from "@/lib/records/describe";
import type { RecordKind } from "@/lib/records/record";
import { KindIcon } from "./kind-icon";
import { useOpenSheet } from "./record-sheet";

export function NewRecordButton({ kind }: { kind: RecordKind }) {
  const openSheet = useOpenSheet();
  return (
    <button
      type="button"
      data-kind={kind}
      onClick={() => openSheet({ kind, record: null })}
      className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-3xl bg-kind-tint text-kind transition-transform active:scale-95"
    >
      <KindIcon kind={kind} className="size-8" />
      <span className="whitespace-nowrap font-bold text-sm">
        {KIND_LABEL[kind]}
      </span>
    </button>
  );
}
