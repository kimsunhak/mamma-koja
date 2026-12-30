/* eslint-disable no-empty-pattern -- Playwright 는 첫 인자로 구조 분해 패턴만 받는다. */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { type Client, createClient } from "@libsql/client";
import {
  type BrowserContext,
  test as base,
  type TestInfo
} from "@playwright/test";
import { createBabyRepository } from "../../src/lib/api/babies";
import { createFamilyRepository } from "../../src/lib/api/families";
import { createSchema } from "../../src/lib/api/schema";
import { createUserRepository } from "../../src/lib/api/users";
import { SERVERS } from "./servers";

export { expect } from "@playwright/test";

function serverFor({ parallelIndex }: TestInfo) {
  const server = SERVERS[parallelIndex];
  if (!server) throw new Error(`${parallelIndex}번 작업에 쓸 서버가 없다`);
  return server;
}

/** 로그인한 채로 시작하는 가족 */
export type Household = { adminId: number; familyId: string };

/** 매번 빈 데이터베이스로 시작한다. */
export const test = base.extend<{ db: Client; household: Household }>({
  baseURL: async ({}, provide, testInfo) => {
    await provide(serverFor(testInfo).url);
  },
  db: async ({}, provide, testInfo) => {
    const { dataDir } = serverFor(testInfo);
    mkdirSync(dataDir, { recursive: true });
    const db = createClient({
      url: `file:${path.join(dataDir, "development.db")}`
    });
    await db.batch(
      ["records", "babies", "invites", "members", "families"]
        .concat("sessions", "users")
        .map((table) => `DROP TABLE IF EXISTS ${table}`),
      "write"
    );
    await createSchema(db);
    await provide(db);
    db.close();
  },
  household: async ({ db, context, baseURL }, provide) => {
    const families = createFamilyRepository(db);
    const adminId = await signInAs(db, context, baseURL!, "엄마");
    const token = await families.issueFirstFamilyInvite(Date.now());
    const familyId = await families.create(
      adminId,
      token,
      "콩이네",
      Date.now()
    );
    await provide({ adminId, familyId: familyId! });
  }
});

/** 로그인 화면을 거치지 않고 로그인한 상태로 만든다. */
export async function signInAs(
  db: Client,
  context: BrowserContext,
  baseURL: string,
  nickname: string
): Promise<number> {
  const users = createUserRepository(db);
  const id = await users.save({
    kakaoId: `kakao-${nickname}`,
    nickname,
    email: `${nickname}@example.com`
  });
  const session = await users.startSession(id, Date.now());
  await context.addCookies([{ name: "session", value: session, url: baseURL }]);
  return id;
}

/** 카카오 화면에서 이 사람으로 로그인하게 한다. */
export async function useKakaoAs(
  context: BrowserContext,
  baseURL: string,
  nickname: string
): Promise<void> {
  await context.addCookies([
    { name: "kakao-user", value: encodeURIComponent(nickname), url: baseURL }
  ]);
}

export async function addBabies(
  db: Client,
  { adminId, familyId }: Household,
  names: string[]
): Promise<void> {
  const babies = createBabyRepository(db);
  for (const name of names) {
    await babies.add(adminId, familyId, { name, birthDate: "2026-10-17" });
  }
}
