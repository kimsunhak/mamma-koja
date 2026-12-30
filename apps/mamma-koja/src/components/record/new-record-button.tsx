"use client";

import type { BabySelection } from "@/lib/api/baby-types";
import { KIND_LABEL } from "@/lib/record-text";
import type { RecordKind } from "@/lib/api/record-types";
import { KindIcon } from "./kind-icon";
import { useOpenSheet } from "./record-sheet";

export function NewRecordButton({
  kind,
  selection
}: {
  kind: RecordKind;
  selection: BabySelection;
}) {
  const openSheet = useOpenSheet();
  const { babies, selected } = selection;

  return (
    <button
      type="button"
      data-kind={kind}
      onClick={() =>
        openSheet({
          kind,
          record: null,
          owner: selected?.id ?? null,
          ownerName: selected && babies.length > 1 ? selected.name : null
        })
      }
      className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-3xl bg-kind-tint text-kind transition-transform active:scale-95"
    >
      <KindIcon kind={kind} className="size-8" />
      <span className="whitespace-nowrap font-bold text-sm">
        {KIND_LABEL[kind]}
      </span>
    </button>
  );
}
