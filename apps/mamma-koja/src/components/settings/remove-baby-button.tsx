"use client";

import { useState } from "react";
import type { BabyWithRecordCount } from "@/lib/api/baby-types";
import { ConfirmDialog } from "../confirm-dialog";
import { removeBaby } from "./baby-profile-actions";

export function RemoveBabyButton({ baby }: { baby: BabyWithRecordCount }) {
  const [confirming, setConfirming] = useState(false);
  const lostRecords =
    baby.recordCount > 0 ? `기록 ${baby.recordCount}개도 함께 지워져요. ` : "";
  return (
    <>
      <button
        type="button"
        className="h-14 rounded-2xl bg-danger-tint px-5 font-bold text-danger"
        onClick={() => setConfirming(true)}
      >
        지우기
      </button>
      {confirming && (
        <ConfirmDialog
          title={`${baby.name} 정보를 지울까요?`}
          description={`${lostRecords}지우면 되돌릴 수 없어요.`}
          confirmLabel="지우기"
          onConfirm={() => removeBaby(baby.id)}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
