import path from "node:path";

const LOCAL_ORIGIN = "http://127.0.0.1:3210";
/** 앱 폴더에서 실행하므로 저장소 루트의 `data` 를 가리킨다. */
const LOCAL_DATA_DIR = "../../data";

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

export function databaseConfig(): { url: string; authToken?: string } {
  // Vercel 의 파일은 서버가 멈추면 사라지므로 파일로 대신하지 않는다.
  if (process.env.VERCEL || process.env.TURSO_DATABASE_URL) {
    return {
      url: required("TURSO_DATABASE_URL"),
      authToken: required("TURSO_AUTH_TOKEN")
    };
  }
  const dataDir = path.resolve(
    /* turbopackIgnore: true */ process.env.MAMMA_KOJA_DATA_DIR ??
      LOCAL_DATA_DIR
  );
  return { url: `file:${path.join(dataDir, "development.db")}` };
}
