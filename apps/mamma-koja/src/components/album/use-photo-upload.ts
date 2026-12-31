"use client";

import { useState } from "react";
import { MAX_PHOTO_BYTES, MAX_THUMBNAIL_BYTES } from "@/lib/photo-input";
import { readTakenAt } from "@/lib/photo-taken-at";
import type { ActionFailure, ActionResult } from "../action-result";
import {
  openPhoto,
  toSquareJpeg,
  toWholeJpeg,
  UNREADABLE_PHOTO
} from "../photo/shrink-photo";
import { addAlbumPhoto } from "./album-actions";

const LARGE_PX = 1600;
const THUMBNAIL_PX = 400;

const DISCONNECTED: ActionFailure = {
  ok: false,
  message: "연결을 확인하고 다시 골라 주세요."
};

async function uploadOne(babyId: number, file: File): Promise<ActionResult> {
  const photo = await openPhoto(file);
  if (!photo) return UNREADABLE_PHOTO;
  const image = await toWholeJpeg(photo, LARGE_PX, MAX_PHOTO_BYTES);
  const thumbnail = await toSquareJpeg(
    photo,
    THUMBNAIL_PX,
    MAX_THUMBNAIL_BYTES
  );
  photo.close();
  const takenAt = readTakenAt(await file.arrayBuffer()) ?? file.lastModified;
  try {
    return await addAlbumPhoto(babyId, takenAt, image, thumbnail);
  } catch {
    return DISCONNECTED;
  }
}

type Progress = { current: number; total: number };

/** 휴대폰의 메모리가 모자라지 않게 한 장씩 올리고, 실패한 사진은 건너뛴다. */
export function usePhotoUpload(babyId: number) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: File[]) {
    setError(null);
    const failures: ActionFailure[] = [];
    for (const [index, file] of files.entries()) {
      setProgress({ current: index + 1, total: files.length });
      const result = await uploadOne(babyId, file);
      if (!result.ok) failures.push(result);
    }
    setProgress(null);
    const [failure] = failures;
    if (failure) {
      setError(
        `사진 ${files.length}장 중 ${failures.length}장을 올리지 못했어요. ${failure.message}`
      );
    }
  }

  return { progress, error, upload };
}
