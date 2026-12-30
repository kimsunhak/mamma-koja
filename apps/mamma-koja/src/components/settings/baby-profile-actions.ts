"use server";

import { revalidatePath } from "next/cache";
import { getBabyProfileRepository } from "@/lib/api/database-client";
import {
  type BabyProfileInput,
  parseBabyProfileInput
} from "@/lib/baby-profile-input";
import { toDateKey } from "@/lib/time";
import type { ActionResult } from "../action-result";

export async function saveBabyProfile(
  raw: BabyProfileInput
): Promise<ActionResult> {
  const parsed = parseBabyProfileInput(raw, toDateKey(Date.now()));
  if (!parsed.ok) return parsed;
  getBabyProfileRepository().save(parsed.profile);
  // 홈도 같은 정보를 보여준다.
  revalidatePath("/", "layout");
  return { ok: true };
}
