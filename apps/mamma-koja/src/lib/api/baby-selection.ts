import { cookies } from "next/headers";
import type { BabySelection } from "./baby-types";
import { getBabyRepository } from "./database-client";

const COOKIE_NAME = "selected-baby";
/** 브라우저가 쿠키를 보관하는 가장 긴 기간 */
const COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

/** 기억한 아기가 없거나 지워졌으면 먼저 추가한 아기를 고른다. */
export async function getBabySelection(): Promise<BabySelection> {
  const rememberedId = Number((await cookies()).get(COOKIE_NAME)?.value);
  const babies = getBabyRepository().list();
  const remembered = babies.find((baby) => baby.id === rememberedId);
  return { babies, selected: remembered ?? babies[0] ?? null };
}

/** 가족마다 다른 아기를 볼 수 있게 휴대폰에 저장한다. */
export async function rememberSelectedBaby(id: number): Promise<void> {
  (await cookies()).set(COOKIE_NAME, String(id), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_SECONDS
  });
}
