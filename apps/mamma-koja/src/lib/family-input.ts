import { z } from "zod";

export const MAX_FAMILY_NAME_LENGTH = 20;

const familyNameSchema = z
  .string()
  .trim()
  .min(1, "가족 이름을 입력해 주세요.")
  .max(
    MAX_FAMILY_NAME_LENGTH,
    `가족 이름은 ${MAX_FAMILY_NAME_LENGTH}자 이하로 입력해 주세요.`
  );

export type ParseFamilyNameResult =
  { ok: true; name: string } | { ok: false; message: string };

export function parseFamilyName(raw: unknown): ParseFamilyNameResult {
  const parsed = familyNameSchema.safeParse(raw);
  return parsed.success
    ? { ok: true, name: parsed.data }
    : {
        ok: false,
        message: parsed.error.issues[0]?.message ?? parsed.error.message
      };
}
