import { tmpdir } from "node:os";
import path from "node:path";

const FIRST_PORT = 3211;

export const KAKAO_PORT = 3219;
export const KAKAO_URL = `http://127.0.0.1:${KAKAO_PORT}`;
export const KAKAO_CLIENT_ID = "e2e-client";

/** 카카오계정에 이메일이 없는 사람 */
export const KAKAO_USER_WITHOUT_EMAIL = "이메일 없는 사람";

/** 동시에 도는 테스트가 서로의 기록을 건드리지 않도록 서버와 데이터를 따로 둔다. */
export const SERVERS = [0, 1, 2].map((index) => ({
  port: FIRST_PORT + index,
  url: `http://127.0.0.1:${FIRST_PORT + index}`,
  dataDir: path.join(tmpdir(), `mamma-koja-e2e-${index}`)
}));
