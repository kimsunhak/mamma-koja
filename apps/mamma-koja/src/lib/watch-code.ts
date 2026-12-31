import { z } from "zod";

export const WATCH_CODE_LENGTH = 6;

const GUIDE = `워치에 보이는 숫자 ${WATCH_CODE_LENGTH}자리를 넣어 주세요.`;

const watchCodeSchema = z
  .string(GUIDE)
  .regex(new RegExp(`^\\d{${WATCH_CODE_LENGTH}}$`), GUIDE);

export type ParseWatchCodeResult =
  { ok: true; code: string } | { ok: false; message: string };

export function parseWatchCode(raw: unknown): ParseWatchCodeResult {
  const parsed = watchCodeSchema.safeParse(raw);
  return parsed.success
    ? { ok: true, code: parsed.data }
    : {
        ok: false,
        message: parsed.error.issues[0]?.message ?? parsed.error.message
      };
}
