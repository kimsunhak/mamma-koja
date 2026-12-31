"use client";

import { useEffect, useId, useRef } from "react";
import type { ActionResult } from "./action-result";
import { ErrorMessage } from "./error-message";
import { useServerAction } from "./use-server-action";

/** 되돌릴 수 없는 일을 하기 전에 한 번 더 묻는다. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<ActionResult>;
  onClose: () => void;
}) {
  const id = useId();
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
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="sheet m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl bg-surface p-5 text-ink"
    >
      <h2 id={`${id}-title`} className="wrap-anywhere font-extrabold text-xl">
        {title}
      </h2>
      <p id={`${id}-description`} className="mt-2 mb-6 text-muted">
        {description}
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="mt-4 flex gap-2">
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
          onClick={() => run(onConfirm, onClose)}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
