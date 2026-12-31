import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

export type KakaoConfig = {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export type KakaoProfile = {
  kakaoId: string;
  nickname: string;
  /** 카카오계정에 이메일이 없거나 제공에 동의하지 않았으면 null */
  email: string | null;
};

const tokenResponseSchema = z.object({ id_token: z.string() });
const claimsSchema = z.object({
  sub: z.string().min(1),
  nonce: z.string(),
  // 닉네임 제공에 동의하지 않을 수 있다.
  nickname: z.string().min(1).default("이름 없음"),
  email: z.string().min(1).nullable().default(null)
});

export function kakaoAuthorizeUrl(
  config: KakaoConfig,
  { state, nonce }: { state: string; nonce: string }
): string {
  const url = new URL("/oauth/authorize", config.issuer);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    nonce
  }).toString();
  return url.toString();
}

export async function fetchKakaoProfile(
  config: KakaoConfig,
  { code, nonce }: { code: string; nonce: string }
): Promise<KakaoProfile> {
  const response = await fetch(new URL("/oauth/token", config.issuer), {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      code
    })
  });
  if (!response.ok) {
    throw new Error(
      `카카오 토큰 요청 실패 ${response.status}: ${await response.text()}`
    );
  }
  const { id_token: idToken } = tokenResponseSchema.parse(
    await response.json()
  );
  const keys = createRemoteJWKSet(
    new URL("/.well-known/jwks.json", config.issuer)
  );
  const { payload } = await jwtVerify(idToken, keys, {
    issuer: config.issuer,
    audience: config.clientId
  });
  const claims = claimsSchema.parse(payload);
  if (claims.nonce !== nonce) throw new Error("카카오 nonce 가 다르다");
  return {
    kakaoId: claims.sub,
    nickname: claims.nickname,
    email: claims.email
  };
}
