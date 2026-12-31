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

export const MAX_MEMBER_DESCRIPTION_LENGTH = 20;

const memberDescriptionSchema = z
  .string()
  .trim()
  .max(
    MAX_MEMBER_DESCRIPTION_LENGTH,
    `설명은 ${MAX_MEMBER_DESCRIPTION_LENGTH}자 이하로 입력해 주세요.`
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

export type ParseMemberDescriptionResult =
  { ok: true; description: string } | { ok: false; message: string };

/** 비워 두면 설명을 지운다. */
export function parseMemberDescription(
  raw: unknown
): ParseMemberDescriptionResult {
  const parsed = memberDescriptionSchema.safeParse(raw);
  return parsed.success
    ? { ok: true, description: parsed.data }
    : {
        ok: false,
        message: parsed.error.issues[0]?.message ?? parsed.error.message
      };
}
