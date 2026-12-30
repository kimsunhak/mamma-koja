import type { Client } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/time";
import { NOW, openTestDatabase } from "./test-database";
import { createUserRepository, type UserRepository } from "./users";

const MOM = { kakaoId: "1001", nickname: "엄마", email: "mom@example.com" };

let db: Client;
let users: UserRepository;

beforeEach(async () => {
  db = await openTestDatabase();
  users = createUserRepository(db);
});

describe("사용자와 로그인", () => {
  it("다시 로그인하면 같은 사람으로 보고 바뀐 닉네임과 이메일을 저장한다", async () => {
    const id = await users.save(MOM);
    const changed = { nickname: "콩이 엄마", email: "new@example.com" };
    expect(await users.save({ ...MOM, ...changed })).toBe(id);
    const token = await users.startSession(id, NOW);
    expect(await users.findBySession(token, NOW)).toEqual({
      id,
      ...changed,
      isAppAdmin: false
    });
  });

  it("저장한 적 없는 사람을 구분한다", async () => {
    expect(await users.isKnown(MOM.kakaoId)).toBe(false);
    await users.save(MOM);
    expect(await users.isKnown(MOM.kakaoId)).toBe(true);
  });

  it("로그아웃했거나 기간이 지난 로그인은 쓸 수 없다", async () => {
    const id = await users.save(MOM);
    const token = await users.startSession(id, NOW);
    const other = await users.startSession(id, NOW);
    expect(await users.findBySession(token, NOW + 400 * DAY_MS)).toBeNull();
    await users.endSession(token);
    expect(await users.findBySession(token, NOW)).toBeNull();
    expect(await users.findBySession(other, NOW)).not.toBeNull();
    expect(await users.findBySession("없는 값", NOW)).toBeNull();
  });

  it("토큰 원문을 데이터베이스에 남기지 않는다", async () => {
    const token = await users.startSession(await users.save(MOM), NOW);
    const { rows } = await db.execute("SELECT * FROM sessions");
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(token);
  });
});
