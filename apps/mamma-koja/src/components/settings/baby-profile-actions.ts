"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBabyRepository } from "@/lib/api/database-client";
import {
  type BabyProfileInput,
  parseBabyProfileInput
} from "@/lib/baby-profile-input";
import { toDateKey } from "@/lib/time";
import type { ActionResult } from "../action-result";

const GONE: ActionResult = {
  ok: false,
  message: "다른 기기에서 이미 지운 아기예요."
};

const LAST_BABY: ActionResult = {
  ok: false,
  message: "마지막 한 명은 지울 수 없어요."
};

const idSchema = z.number().int().positive();

// 홈과 날짜별 화면도 같은 정보를 보여준다.
function refreshAll(): void {
  revalidatePath("/", "layout");
}

export async function addBaby(raw: BabyProfileInput): Promise<ActionResult> {
  const parsed = parseBabyProfileInput(raw, toDateKey(Date.now()));
  if (!parsed.ok) return parsed;
  getBabyRepository().add(parsed.profile);
  refreshAll();
  return { ok: true };
}

export async function updateBaby(
  id: number,
  raw: BabyProfileInput
): Promise<ActionResult> {
  const parsed = parseBabyProfileInput(raw, toDateKey(Date.now()));
  if (!parsed.ok) return parsed;
  const updated = getBabyRepository().update(
    idSchema.parse(id),
    parsed.profile
  );
  refreshAll();
  return updated ? { ok: true } : GONE;
}

export async function removeBaby(id: number): Promise<ActionResult> {
  const removed = getBabyRepository().remove(idSchema.parse(id));
  refreshAll();
  return removed ? { ok: true } : LAST_BABY;
}
