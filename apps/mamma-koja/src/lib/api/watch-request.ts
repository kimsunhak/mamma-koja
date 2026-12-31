import { getRepositories } from "./database-client";

const BEARER = "Bearer ";

/** 연결된 워치가 보낸 요청이 아니면 null */
export async function findWatchUser(request: Request): Promise<number | null> {
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith(BEARER)) return null;
  const { watches } = getRepositories();
  return watches.findUserId(authorization.slice(BEARER.length));
}

/** JSON 이 아니면 null. 이어지는 입력 검증이 거절한다. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

/** 워치는 상태 번호로 할 일을 정하고 `message` 를 그대로 보여준다. */
export function refuse(status: 400 | 401 | 409 | 503, message: string) {
  return Response.json({ message }, { status });
}

export function refuseUnconnected() {
  return refuse(401, "휴대폰과 다시 연결해 주세요.");
}
