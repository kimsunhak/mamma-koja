const LOCAL_ORIGIN = "http://127.0.0.1:3210";
/** `pnpm dev` 가 함께 켜는 개발용 데이터베이스 */
const LOCAL_DATABASE_URL = "postgres://postgres@127.0.0.1:3220/postgres";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`환경 변수 ${name} 이 없어요.`);
  return value;
}

/** 카카오에 등록한 주소와 글자 하나까지 같아야 한다. */
export function appOrigin(): string {
  if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN;
  if (!process.env.VERCEL) return LOCAL_ORIGIN;
  return `https://${required("VERCEL_PROJECT_PRODUCTION_URL")}`;
}

export function kakaoConfig() {
  return {
    issuer: process.env.KAKAO_ISSUER ?? "https://kauth.kakao.com",
    clientId: required("KAKAO_REST_API_KEY"),
    clientSecret: required("KAKAO_CLIENT_SECRET"),
    redirectUri: `${appOrigin()}/api/auth/kakao/callback`
  };
}

export function databaseUrl(): string {
  // Vercel 에서 주소가 빠졌으면 개발용 데이터베이스로 대신하지 않고 실패한다.
  if (process.env.VERCEL) return required("POSTGRES_URL");
  return process.env.POSTGRES_URL || LOCAL_DATABASE_URL;
}
