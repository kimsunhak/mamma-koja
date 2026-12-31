"use client";

import { ErrorMessage } from "../error-message";
import { usePhotoUpload } from "./use-photo-upload";

/** 여러 장을 고를 수 있고, 고르면 바로 올린다. */
export function UploadPhotosButton({ babyId }: { babyId: number }) {
  const { progress, error, upload } = usePhotoUpload(babyId);
  return (
    <div className="space-y-3">
      <label className="flex h-14 cursor-pointer items-center justify-center rounded-2xl bg-accent-tint font-bold text-accent focus-within:outline-2 focus-within:outline-accent has-disabled:opacity-60">
        {progress
          ? `${progress.total}장 중 ${progress.current}장째 올리는 중`
          : "사진 올리기"}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={progress !== null}
          className="sr-only"
          onChange={(event) => {
            const input = event.currentTarget;
            const files = Array.from(input.files ?? []);
            // 비워 두지 않으면 실패한 뒤 같은 사진을 다시 골라도 알 수 없다.
            input.value = "";
            void upload(files);
          }}
        />
      </label>
      <p className="text-muted text-sm">
        사진을 줄여서 올리고 따로 백업하지 않아요. 원본은 휴대폰에 남겨 두세요.
      </p>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}
