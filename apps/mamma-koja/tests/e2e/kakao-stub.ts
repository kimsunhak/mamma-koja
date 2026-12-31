import { createServer } from "node:http";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import {
  KAKAO_CLIENT_ID,
  KAKAO_PORT,
  KAKAO_URL,
  KAKAO_USER_WITHOUT_EMAIL
} from "./servers";

const KEY_ID = "e2e";

/**
 * 카카오 대신 로그인시켜 준다. 동의 화면 대신 `kakao-user` 쿠키에 적힌 사람으로
 * 바로 돌려보낸다. 쿠키는 포트를 가리지 않아 테스트가 앱 주소에 심어도 전달된다.
 */
async function main() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: KEY_ID, alg: "RS256" };

  createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", KAKAO_URL);
    const json = (body: unknown) => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(body));
    };

    if (url.pathname === "/.well-known/jwks.json") return json({ keys: [jwk] });
    if (url.pathname === "/oauth/authorize") {
      const user = /kakao-user=([^;]+)/.exec(request.headers.cookie ?? "")?.[1];
      const back = new URL(url.searchParams.get("redirect_uri")!);
      back.searchParams.set("state", url.searchParams.get("state")!);
      if (user) {
        const nonce = url.searchParams.get("nonce")!;
        back.searchParams.set("code", `${user}.${nonce}`);
      } else {
        back.searchParams.set("error", "access_denied");
      }
      response.writeHead(302, { location: back.toString() });
      return response.end();
    }
    if (url.pathname === "/oauth/token") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const code = new URLSearchParams(body).get("code")!;
      const separator = code.indexOf(".");
      const nickname = decodeURIComponent(code.slice(0, separator));
      const idToken = await new SignJWT({
        nonce: code.slice(separator + 1),
        nickname,
        ...(nickname !== KAKAO_USER_WITHOUT_EMAIL && {
          email: `${nickname}@example.com`
        })
      })
        .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
        .setIssuer(KAKAO_URL)
        .setAudience(KAKAO_CLIENT_ID)
        .setSubject(`kakao-${nickname}`)
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(privateKey);
      return json({ id_token: idToken });
    }
    response.end("ok");
  }).listen(KAKAO_PORT, "127.0.0.1");
}

void main();
