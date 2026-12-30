import { fetchKakaoProfile } from "@/lib/kakao-login";
import { kakaoConfig } from "@/lib/server-config";
import { getRepositories } from "./database-client";
import type { LoginAttempt } from "./login-attempt";
import { signIn } from "./viewer";

export type SignInResult =
  { ok: true } | { ok: false; problem: "invite" | "email" };

/** 처음 온 사람은 쓸 수 있는 초대가 있을 때만 저장한다. */
export async function signInWithKakao(
  code: string,
  { nonce, invite }: LoginAttempt
): Promise<SignInResult> {
  const { email, ...profile } = await fetchKakaoProfile(kakaoConfig(), {
    code,
    nonce
  });
  const { users, families } = await getRepositories();
  const canEnter =
    (await users.isKnown(profile.kakaoId)) ||
    (invite !== null &&
      (await families.findInvite(invite, Date.now())) !== null);
  if (!canEnter) return { ok: false, problem: "invite" };
  if (email === null) return { ok: false, problem: "email" };
  await signIn(await users.save({ ...profile, email }));
  return { ok: true };
}
