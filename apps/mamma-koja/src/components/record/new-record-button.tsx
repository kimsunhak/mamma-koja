"use client";

import type { Baby } from "@/lib/api/baby-types";
import { KIND_LABEL } from "@/lib/record-text";
import type { RecordKind } from "@/lib/api/record-types";
import { KindIcon } from "./kind-icon";
import { useOpenSheet } from "./record-sheet";

export function NewRecordButton({
  kind,
  baby,
  showsBabyName
}: {
  kind: RecordKind;
  baby: Baby;
  /** 아기가 여럿이라 누구의 기록인지 알려야 하는지 */
  showsBabyName: boolean;
}) {
  const openSheet = useOpenSheet();

  return (
    <button
      type="button"
      data-kind={kind}
      onClick={() =>
        openSheet({
          kind,
          record: null,
          babyId: baby.id,
          babyName: showsBabyName ? baby.name : null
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
