"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { requireViewer } from "@/lib/api/viewer";
import {
  type BabyProfileInput,
  parseBabyProfileInput
} from "@/lib/baby-profile-input";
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
  const { babies } = await getRepositories();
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
  const { babies } = await getRepositories();
  const updated = await babies.update(
    viewer.id,
    idSchema.parse(id),
    parsed.profile
  );
  refreshAll();
  return updated ? { ok: true } : GONE;
}

export async function removeBaby(id: number): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { babies } = await getRepositories();
  const removed = await babies.remove(viewer.id, idSchema.parse(id));
  refreshAll();
  return removed ? { ok: true } : NOT_REMOVED;
}
