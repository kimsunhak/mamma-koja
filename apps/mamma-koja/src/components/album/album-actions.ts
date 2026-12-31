"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { requireViewer } from "@/lib/api/viewer";
import { MAX_THUMBNAIL_BYTES, parsePhoto } from "@/lib/photo-input";
import type { ActionResult } from "../action-result";

const GONE: ActionResult = {
  ok: false,
  message: "다른 기기에서 이미 지운 아기예요."
};

const idSchema = z.number().int().positive();
const takenAtSchema = z.number().int();
const photoIdSchema = z.uuid();

export async function addAlbumPhoto(
  babyId: number,
  takenAt: number,
  rawImage: Blob,
  rawThumbnail: Blob
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const image = await parsePhoto(rawImage);
  if (!image.ok) return image;
  const thumbnail = await parsePhoto(rawThumbnail, MAX_THUMBNAIL_BYTES);
  if (!thumbnail.ok) return thumbnail;

  const { albumPhotos } = getRepositories();
  const added = await albumPhotos.add(viewer.id, idSchema.parse(babyId), {
    // 카메라의 시계가 빠르면 아직 오지 않은 날짜가 맨 앞에 남는다.
    takenAt: Math.min(takenAtSchema.parse(takenAt), Date.now()),
    image: image.image,
    thumbnail: thumbnail.image
  });
  revalidatePath("/album");
  return added ? { ok: true } : GONE;
}

export async function removeAlbumPhoto(id: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { albumPhotos } = getRepositories();
  await albumPhotos.remove(viewer.id, photoIdSchema.parse(id));
  revalidatePath("/album");
  return { ok: true };
}
