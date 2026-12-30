"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRecordRepository } from "@/lib/api/database-client";
import { parseRecordInput, type RecordInput } from "@/lib/record-input";

export type ActionResult = { ok: true } | { ok: false; message: string };

const GONE: ActionResult = {
  ok: false,
  message: "다른 기기에서 이미 바꾼 기록이에요. 목록을 다시 확인해 주세요."
};

const idSchema = z.number().int().positive();

// 모든 화면이 같은 기록을 보여주므로 바뀔 때마다 전체를 새로 그린다.
function refreshAll(): void {
  revalidatePath("/", "layout");
}

export async function createRecord(raw: RecordInput): Promise<ActionResult> {
  const parsed = parseRecordInput(raw, Date.now());
  if (!parsed.ok) return parsed;
  getRecordRepository().create(parsed.input);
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
