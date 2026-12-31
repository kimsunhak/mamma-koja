const LOCAL_ORIGIN = "http://127.0.0.1:3210";
/** `pnpm dev` 가 함께 켜는 개발용 데이터베이스 */
const LOCAL_DATABASE_URL = "postgres://postgres@127.0.0.1:3220/postgres";
/** `pnpm dev` 가 함께 켜는 개발용 사진 저장소 */
const LOCAL_STORAGE_URL = "http://127.0.0.1:3230";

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

/** 열쇠는 모든 사진을 읽고 지울 수 있어서 서버에서만 쓴다. */
export function photoStorageConfig(): { url: string; secretKey: string } {
  const isLocal = !process.env.VERCEL && !process.env.SUPABASE_URL;
  return isLocal
    ? { url: LOCAL_STORAGE_URL, secretKey: "local" }
    : {
        url: required("SUPABASE_URL"),
        secretKey: required("SUPABASE_SECRET_KEY")
      };
}

const SUPABASE_TRANSACTION_PORT = "6543";
const SUPABASE_SESSION_PORT = "5432";

/** 트랜잭션마다 연결이 바뀌는 주소에서는 겹친 배포를 막는 잠금이 풀리지 않을 수 있다. */
export function migrationDatabaseUrl(): string {
  const url = new URL(databaseUrl());
  if (url.port === SUPABASE_TRANSACTION_PORT) url.port = SUPABASE_SESSION_PORT;
  return url.href;
}
