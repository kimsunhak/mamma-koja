import { cookies } from "next/headers";
import type { BabySelection } from "./baby-types";
import { getRepositories } from "./database-client";

const COOKIE_NAME = "selected-baby";
/** 브라우저가 쿠키를 보관하는 가장 긴 기간 */
const COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

/** 기억한 아기가 없거나 볼 수 없게 됐으면 첫 아기를 고른다. */
export async function getBabySelection(userId: number): Promise<BabySelection> {
  const rememberedId = Number((await cookies()).get(COOKIE_NAME)?.value);
  const repositories = await getRepositories();
  const [babies, families] = await Promise.all([
    repositories.babies.list(userId),
    repositories.families.list(userId)
  ]);
  const remembered = babies.find((baby) => baby.id === rememberedId);
  return { babies, families, selected: remembered ?? babies[0] ?? null };
}

/** 휴대폰마다 다른 아기를 볼 수 있게 휴대폰에 저장한다. */
export async function rememberSelectedBaby(id: number): Promise<void> {
  (await cookies()).set(COOKIE_NAME, String(id), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_SECONDS
  });
}
