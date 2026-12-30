"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { rememberSelectedBaby } from "@/lib/api/baby-selection";
import type { ActionResult } from "../action-result";

const idSchema = z.number().int().positive();

export async function selectBaby(id: number): Promise<ActionResult> {
  await rememberSelectedBaby(idSchema.parse(id));
  // 홈과 날짜별 화면이 같은 아기를 보여준다.
  revalidatePath("/", "layout");
  return { ok: true };
}
