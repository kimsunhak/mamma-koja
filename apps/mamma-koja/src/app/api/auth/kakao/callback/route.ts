import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { signInWithKakao } from "@/lib/api/kakao-sign-in";
import { finishLoginAttempt } from "@/lib/api/login-attempt";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const attempt = await finishLoginAttempt(params.get("state"));
  const code = params.get("code");
  // 카카오 화면에서 취소하면 code 없이 돌아온다.
  if (!attempt || !code) redirect("/login?problem=retry");

  const result = await signInWithKakao(code, attempt);
  if (!result.ok) redirect(`/login?problem=${result.problem}`);
  redirect(
    attempt.invite ? `/invite/${encodeURIComponent(attempt.invite)}` : "/"
  );
}
