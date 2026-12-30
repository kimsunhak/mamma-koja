"use client";

import { useEffect, useRef, useState } from "react";
import type { BabyWithRecordCount } from "@/lib/api/baby-types";
import { useServerAction } from "../use-server-action";
import { removeBaby } from "./baby-profile-actions";

export function RemoveBabyButton({ baby }: { baby: BabyWithRecordCount }) {
  const [confirming, setConfirming] = useState(false);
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
        <ConfirmDialog baby={baby} onClose={() => setConfirming(false)} />
      )}
    </>
  );
}

function ConfirmDialog({
  baby,
  onClose
}: {
  baby: BabyWithRecordCount;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { pending, error, run } = useServerAction();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="remove-baby-title"
      aria-describedby="remove-baby-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="sheet m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl bg-surface p-5 text-ink"
    >
      <h2
        id="remove-baby-title"
        className="wrap-anywhere font-extrabold text-xl"
      >
        {baby.name} 정보를 지울까요?
      </h2>
      <p id="remove-baby-description" className="mt-2 text-muted">
        {baby.recordCount > 0 && `기록 ${baby.recordCount}개도 함께 지워져요. `}
        지우면 되돌릴 수 없어요.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-danger-tint p-4 text-danger text-sm"
        >
          {error}
        </p>
      )}
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="h-14 flex-1 rounded-2xl bg-page font-bold text-muted disabled:opacity-60"
          onClick={onClose}
        >
          취소
        </button>
        <button
          type="button"
          disabled={pending}
          className="h-14 flex-1 rounded-2xl bg-danger-tint font-bold text-danger disabled:opacity-60"
          onClick={() => run(() => removeBaby(baby.id), onClose)}
        >
          {pending ? "지우는 중" : "지우기"}
        </button>
      </div>
    </dialog>
  );
}
