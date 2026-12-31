import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;

export function createToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** 무작위 값이라 소금 없이 해시해도 거꾸로 찾을 수 없다. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
