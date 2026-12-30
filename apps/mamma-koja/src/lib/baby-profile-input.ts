import { z } from "zod";
import type { BabyProfile } from "./api/baby-profile-types";
import { isDateKey } from "./time";

export const MAX_NAME_LENGTH = 20;

const BIRTH_DATE_MISSING = "생년월일을 골라 주세요.";

const babyProfileInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "이름을 입력해 주세요.")
    .max(MAX_NAME_LENGTH, `이름은 ${MAX_NAME_LENGTH}자 이하로 입력해 주세요.`),
  birthDate: z.string(BIRTH_DATE_MISSING).refine(isDateKey, BIRTH_DATE_MISSING)
});

/** 화면에서 보내는 값. 생년월일을 아직 고르지 않았으면 null 이다. */
export type BabyProfileInput = { name: string; birthDate: string | null };

export type ParseBabyProfileResult =
  { ok: true; profile: BabyProfile } | { ok: false; message: string };

export function parseBabyProfileInput(
  raw: unknown,
  today: string
): ParseBabyProfileResult {
  const parsed = babyProfileInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? parsed.error.message
    };
  }
  if (parsed.data.birthDate > today) {
    return { ok: false, message: "생년월일이 아직 오지 않은 날이에요." };
  }
  return { ok: true, profile: parsed.data };
}
