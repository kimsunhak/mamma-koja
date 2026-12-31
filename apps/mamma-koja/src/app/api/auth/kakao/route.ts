import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { startLoginAttempt } from "@/lib/api/login-attempt";
import { kakaoAuthorizeUrl } from "@/lib/kakao-login";
import { kakaoConfig } from "@/lib/server-config";

export async function GET(request: NextRequest) {
  const attempt = await startLoginAttempt(
    request.nextUrl.searchParams.get("invite")
  );
  redirect(kakaoAuthorizeUrl(kakaoConfig(), attempt));
}
