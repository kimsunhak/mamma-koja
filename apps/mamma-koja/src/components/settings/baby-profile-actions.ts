"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { requireViewer } from "@/lib/api/viewer";
import {
  type BabyProfileInput,
  parseBabyProfileInput
} from "@/lib/baby-profile-input";
import { parsePhoto } from "@/lib/photo-input";
import { toDateKey } from "@/lib/time";
import type { ActionResult } from "../action-result";

const NOT_IN_FAMILY: ActionResult = {
  ok: false,
  message: "이 가족에 더는 들어갈 수 없어요. 관리자에게 물어봐 주세요."
};

const GONE: ActionResult = {
  ok: false,
  message: "다른 기기에서 이미 지운 아기예요."
};

const NOT_REMOVED: ActionResult = {
  ok: false,
  message:
    "지우지 못했어요. 관리자만 지울 수 있고, 마지막 한 명은 지울 수 없어요."
};

const idSchema = z.number().int().positive();
const familyIdSchema = z.uuid();

// 홈과 날짜별 화면도 같은 정보를 보여준다.
function refreshAll(): void {
  revalidatePath("/", "layout");
}

export async function addBaby(
  familyId: string,
  raw: BabyProfileInput
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = parseBabyProfileInput(raw, toDateKey(Date.now()));
  if (!parsed.ok) return parsed;
  const { babies } = getRepositories();
  const added = await babies.add(
    viewer.id,
    familyIdSchema.parse(familyId),
    parsed.profile
  );
  refreshAll();
  return added ? { ok: true } : NOT_IN_FAMILY;
}

export async function updateBaby(
  id: number,
  raw: BabyProfileInput
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = parseBabyProfileInput(raw, toDateKey(Date.now()));
  if (!parsed.ok) return parsed;
  const { babies } = getRepositories();
  const updated = await babies.update(
    viewer.id,
    idSchema.parse(id),
    parsed.profile
  );
  refreshAll();
  return updated ? { ok: true } : GONE;
}

export async function saveBabyPhoto(
  id: number,
  raw: Blob
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = await parsePhoto(raw);
  if (!parsed.ok) return parsed;
  const { babyPhotos } = getRepositories();
  const saved = await babyPhotos.save(
    viewer.id,
    idSchema.parse(id),
    parsed.image
  );
  refreshAll();
  return saved ? { ok: true } : GONE;
}

export async function removeBabyPhoto(id: number): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { babyPhotos } = getRepositories();
  await babyPhotos.remove(viewer.id, idSchema.parse(id));
  refreshAll();
  return { ok: true };
}

export async function removeBaby(id: number): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { babies, albumPhotos } = getRepositories();
  const babyId = idSchema.parse(id);
  const removed = await babies.remove(viewer.id, babyId);
  // 아기는 이미 지워져서, 파일을 지우지 못해도 실패로 알리지 않는다.
  if (removed) after(() => albumPhotos.removeFilesOfRemovedBaby(babyId));
  refreshAll();
  return removed ? { ok: true } : NOT_REMOVED;
}
