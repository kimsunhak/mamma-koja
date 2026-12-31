import type { Pool } from "pg";
import { emptyDatabase } from "../../../tests/empty-database";
import { startLocalPostgres } from "../../../tests/local-postgres";
import { createFamilyRepository } from "./families";
import { openDatabase } from "./open-database";
import { createUserRepository } from "./users";

export const NOW = Date.parse("2026-12-29T12:00:00+09:00");

let shared: Promise<Pool> | undefined;

/** 켜는 데 오래 걸려서 테스트 파일마다 하나를 비워 가며 쓴다. */
export async function openTestDatabase(): Promise<Pool> {
  shared ??= startLocalPostgres({ port: 0 }).then(openDatabase);
  const db = await shared;
  await emptyDatabase(db);
  return db;
}

/** 새 가족 링크로 들어와 가족을 만든 관리자 */
export async function addFamily(db: Pool, name: string) {
  const users = createUserRepository(db);
  const families = createFamilyRepository(db);
  const adminId = await users.save({
    kakaoId: `kakao-${name}`,
    nickname: name,
    email: `${name}@example.com`
  });
  const token = await families.issueFirstFamilyInvite(NOW);
  const familyId = await families.create(adminId, token, `${name}네`, NOW);
  if (!familyId) throw new Error("가족을 만들지 못했다");
  return { adminId, familyId };
}

export async function addMember(
  db: Pool,
  family: { adminId: number; familyId: string },
  nickname: string
): Promise<number> {
  const families = createFamilyRepository(db);
  const userId = await createUserRepository(db).save({
    kakaoId: `kakao-${nickname}`,
    nickname,
    email: `${nickname}@example.com`
  });
  const token = await families.issueMemberInvite(
    family.adminId,
    family.familyId,
    NOW
  );
  if (!token) throw new Error("초대 링크를 만들지 못했다");
  await families.join(userId, token, NOW);
  return userId;
}
