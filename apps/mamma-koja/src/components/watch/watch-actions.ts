"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { requireViewer } from "@/lib/api/viewer";
import { parseWatchCode } from "@/lib/watch-code";
import type { ActionFailure, ActionResult } from "../action-result";

const REFUSED: Record<"wrong-code" | "blocked", ActionFailure> = {
  "wrong-code": {
    ok: false,
    message:
      "맞는 숫자가 없어요. 워치에 보이는 숫자를 다시 확인해 주세요. 숫자는 10분마다 바뀌어요."
  },
  blocked: {
    ok: false,
    message: "여러 번 틀려서 잠시 막았어요. 10분 뒤에 다시 시도해 주세요."
  }
};

const watchIdSchema = z.number().int().positive();

export async function connectWatch(rawCode: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = parseWatchCode(rawCode);
  if (!parsed.ok) return parsed;
  const { watches } = getRepositories();
  const result = await watches.connect(viewer.id, parsed.code, Date.now());
  if (result !== "connected") return REFUSED[result];
  revalidatePath("/settings");
  return { ok: true };
}

export async function disconnectWatch(watchId: number): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { watches } = getRepositories();
  await watches.disconnect(viewer.id, watchIdSchema.parse(watchId));
  revalidatePath("/settings");
  return { ok: true };
}
