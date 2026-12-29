"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { KIND_LABEL } from "@/lib/records/describe";
import { KindBadge } from "./kind-icon";
import { type FormTarget, RecordForm } from "./record-form";

const OpenSheetContext = createContext<((target: FormTarget) => void) | null>(
  null,
);

export function useOpenSheet() {
  const open = useContext(OpenSheetContext);
  if (!open) throw new Error("RecordSheetProvider 안에서만 쓸 수 있다");
  return open;
}

export function RecordSheetProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<FormTarget | null>(null);
  return (
    <OpenSheetContext value={setTarget}>
      {children}
      {target && <Sheet target={target} onClose={() => setTarget(null)} />}
    </OpenSheetContext>
  );
}

function Sheet({
  target,
  onClose,
}: {
  target: FormTarget;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="sheet-title"
      data-kind={target.kind}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="sheet mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-surface px-5 pt-5 text-ink"
    >
      <div className="mb-6 flex items-center gap-3">
        <KindBadge kind={target.kind} />
        <h2 id="sheet-title" className="flex-1 font-display text-2xl">
          {KIND_LABEL[target.kind]} {target.record ? "고치기" : "기록"}
        </h2>
        <button
          type="button"
          className="h-11 rounded-2xl px-3 text-muted"
          onClick={onClose}
        >
          닫기
        </button>
      </div>
      <RecordForm target={target} onDone={onClose} />
    </dialog>
  );
}
