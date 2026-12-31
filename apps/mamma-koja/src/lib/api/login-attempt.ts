import { cookies } from "next/headers";
import { z } from "zod";
import { createToken } from "./token";

const COOKIE_NAME = "login-attempt";
const MAX_AGE_SECONDS = 10 * 60;

const attemptSchema = z.object({
  state: z.string(),
  nonce: z.string(),
  invite: z.string().nullable()
});

export type LoginAttempt = z.infer<typeof attemptSchema>;

/** 카카오에 다녀오는 동안 같은 브라우저인지 확인할 값을 남긴다. */
export async function startLoginAttempt(
  invite: string | null
): Promise<LoginAttempt> {
  const attempt = { state: createToken(), nonce: createToken(), invite };
  (await cookies()).set(COOKIE_NAME, JSON.stringify(attempt), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: MAX_AGE_SECONDS
  });
  return attempt;
}

/** 한 번만 쓸 수 있다. 시작한 적이 없거나 `state` 가 다르면 null */
export async function finishLoginAttempt(
  state: string | null
): Promise<LoginAttempt | null> {
  const store = await cookies();
  const saved = store.get(COOKIE_NAME)?.value;
  store.delete(COOKIE_NAME);
  if (!saved) return null;
  const attempt = attemptSchema.parse(JSON.parse(saved));
  return attempt.state === state ? attempt : null;
}
