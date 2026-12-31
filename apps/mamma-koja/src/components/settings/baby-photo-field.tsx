"use client";

import { type ChangeEvent, useState } from "react";
import type { Baby } from "@/lib/api/baby-types";
import type { ActionFailure } from "../action-result";
import { BabyPhoto } from "../baby/baby-photo";
import { ConfirmDialog } from "../confirm-dialog";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { removeBabyPhoto, saveBabyPhoto } from "./baby-profile-actions";
import { shrinkPhoto } from "./shrink-photo";

const UNREADABLE: ActionFailure = {
  ok: false,
  message: "이 파일은 사진으로 열 수 없어요. 다른 사진을 골라 주세요."
};

/** 고르면 바로 저장한다. */
export function BabyPhotoField({ baby }: { baby: Baby }) {
  const [confirming, setConfirming] = useState(false);
  const { pending, error, run } = useServerAction();
  const { id, name, photoId } = baby;
  const uploadLabel = photoId ? "사진 바꾸기" : "사진 올리기";

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    // 비워 두지 않으면 실패한 뒤 같은 사진을 다시 골라도 알 수 없다.
    input.value = "";
    run(async () => {
      const photo = await shrinkPhoto(file);
      return photo ? saveBabyPhoto(id, photo) : UNREADABLE;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        {photoId ? (
          <BabyPhoto photoId={photoId} name={name} className="size-20" />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-20 shrink-0 items-center justify-center rounded-full bg-accent-tint font-extrabold text-2xl text-accent"
          >
            {Array.from(name)[0]}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <label className="flex h-11 cursor-pointer items-center rounded-2xl bg-accent-tint px-4 font-bold text-accent text-sm focus-within:outline-2 focus-within:outline-accent has-disabled:opacity-60">
            {pending ? "올리는 중" : uploadLabel}
            <input
              type="file"
              accept="image/*"
              disabled={pending}
              className="sr-only"
              onChange={upload}
            />
          </label>
          {photoId && (
            <button
              type="button"
              disabled={pending}
              className="h-11 rounded-2xl bg-page px-4 font-bold text-muted text-sm disabled:opacity-60"
              onClick={() => setConfirming(true)}
            >
              사진 지우기
            </button>
          )}
        </div>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {confirming && (
        <ConfirmDialog
          title={`${name} 사진을 지울까요?`}
          description="지우면 되돌릴 수 없어요."
          confirmLabel="지우기"
          onConfirm={() => removeBabyPhoto(id)}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
