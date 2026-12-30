"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { RecordOwner } from "@/lib/api/baby-types";
import {
  getBabyRepository,
  getRecordRepository
} from "@/lib/api/database-client";
import { parseRecordInput, type RecordInput } from "@/lib/record-input";
import type { ActionResult } from "../action-result";

const GONE: ActionResult = {
  ok: false,
  message: "다른 기기에서 이미 바꾼 기록이에요. 목록을 다시 확인해 주세요."
};

const BABIES_CHANGED: ActionResult = {
  ok: false,
  message:
    "다른 기기에서 아기 정보를 바꿔서 저장하지 않았어요. 이 창을 닫고 다시 기록해 주세요."
};

const idSchema = z.number().int().positive();

// 모든 화면이 같은 기록을 보여주므로 바뀔 때마다 전체를 새로 그린다.
function refreshAll(): void {
  revalidatePath("/", "layout");
}

export async function createRecord(
  rawOwner: RecordOwner,
  raw: RecordInput
): Promise<ActionResult> {
  const owner = idSchema.nullable().parse(rawOwner);
  const parsed = parseRecordInput(raw, Date.now());
  if (!parsed.ok) return parsed;
  if (!getBabyRepository().canRecord(owner)) {
    refreshAll();
    return BABIES_CHANGED;
  }
  getRecordRepository().create(owner, parsed.input);
  refreshAll();
  return { ok: true };
}

export async function updateRecord(
  id: number,
  raw: RecordInput
): Promise<ActionResult> {
  const parsed = parseRecordInput(raw, Date.now());
  if (!parsed.ok) return parsed;
  const updated = getRecordRepository().update(
    idSchema.parse(id),
    parsed.input
  );
  refreshAll();
  return updated ? { ok: true } : GONE;
}

export async function finishRecord(id: number): Promise<ActionResult> {
  const finished = getRecordRepository().finish(idSchema.parse(id), Date.now());
  refreshAll();
  return finished ? { ok: true } : GONE;
}

export async function deleteRecord(id: number): Promise<ActionResult> {
  getRecordRepository().remove(idSchema.parse(id));
  refreshAll();
  return { ok: true };
}
