import type { Pool } from "pg";
import { beforeEach, describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/time";
import { createFamilyRepository, type FamilyRepository } from "./families";
import { addFamily, addMember, NOW, openTestDatabase } from "./test-database";
import { createUserRepository, type UserRepository } from "./users";

let db: Pool;
let families: FamilyRepository;
let users: UserRepository;

beforeEach(async () => {
  db = await openTestDatabase();
  families = createFamilyRepository(db);
  users = createUserRepository(db);
});

const saveUser = (name: string) =>
  users.save({
    kakaoId: `kakao-${name}`,
    nickname: name,
    email: `${name}@example.com`
  });

describe("새 가족 링크", () => {
  it("링크로 가족을 만든 사람이 가족 관리자가 된다", async () => {
    const { adminId, familyId } = await addFamily(db, "콩이");
    expect(await families.list(adminId)).toEqual([
      { id: familyId, name: "콩이네", role: "admin" }
    ]);
  });

  it("한 번 쓴 링크로는 가족을 더 만들 수 없다", async () => {
    const [first, second] = [await saveUser("엄마"), await saveUser("이웃")];
    const token = await families.issueFirstFamilyInvite(NOW);
    expect(await families.create(first, token, "콩이네", NOW)).not.toBeNull();
    expect(await families.create(second, token, "이웃네", NOW)).toBeNull();
    expect(await families.list(second)).toEqual([]);
  });

  it("첫 가족을 만든 사람만 앱 관리자로서 새 가족 링크를 만든다", async () => {
    const { adminId } = await addFamily(db, "콩이");
    const token = await families.issueFamilyInvite(adminId, NOW);
    expect(await families.findInvite(token!, NOW)).toEqual({ kind: "family" });

    const friend = await saveUser("친구");
    expect(await families.create(friend, token!, "친구네", NOW)).not.toBeNull();
    expect(await families.issueFamilyInvite(friend, NOW)).toBeNull();
  });

  it("앱 관리자가 있으면 명령으로 만든 링크도 앱 관리자를 늘리지 않는다", async () => {
    await addFamily(db, "콩이");
    const { adminId: later } = await addFamily(db, "이웃");
    expect(await families.issueFamilyInvite(later, NOW)).toBeNull();
  });
});

describe("가족 초대 링크", () => {
  it("여러 명이 같은 링크로 구성원이 된다", async () => {
    const { adminId, familyId } = await addFamily(db, "콩이");
    const token = await families.issueMemberInvite(adminId, familyId, NOW);
    expect(await families.findInvite(token!, NOW)).toEqual({
      kind: "member",
      familyId,
      familyName: "콩이네"
    });
    for (const name of ["아빠", "할머니"]) {
      const userId = await saveUser(name);
      expect(await families.join(userId, token!, NOW)).toBe(true);
      expect(await families.list(userId)).toEqual([
        { id: familyId, name: "콩이네", role: "member" }
      ]);
    }
  });

  it("관리자가 링크를 다시 열어도 권한이 내려가지 않는다", async () => {
    const { adminId, familyId } = await addFamily(db, "콩이");
    const token = await families.issueMemberInvite(adminId, familyId, NOW);
    expect(await families.join(adminId, token!, NOW)).toBe(true);
    expect((await families.list(adminId))[0]?.role).toBe("admin");
  });

  it("7일이 지났거나 새로 만들어 대신한 링크는 쓸 수 없다", async () => {
    const { adminId, familyId } = await addFamily(db, "콩이");
    const userId = await saveUser("아빠");
    const old = await families.issueMemberInvite(adminId, familyId, NOW);
    const current = await families.issueMemberInvite(adminId, familyId, NOW);

    expect(await families.findInvite(old!, NOW)).toBeNull();
    expect(await families.join(userId, old!, NOW)).toBe(false);
    const expired = NOW + 7 * DAY_MS;
    expect(await families.findInvite(current!, expired)).toBeNull();
    expect(await families.join(userId, current!, expired)).toBe(false);
    expect(await families.list(userId)).toEqual([]);
  });

  it("구성원과 다른 가족의 관리자는 링크를 만들 수 없다", async () => {
    const family = await addFamily(db, "콩이");
    const member = await addMember(db, family, "할머니");
    const { adminId: outsider } = await addFamily(db, "이웃");
    for (const actor of [member, outsider]) {
      expect(
        await families.issueMemberInvite(actor, family.familyId, NOW)
      ).toBeNull();
    }
  });

  it("한 사람이 여러 가족에 들어갈 수 있다", async () => {
    const son = await addFamily(db, "아들");
    const daughter = await addFamily(db, "딸");
    const grandma = await addMember(db, son, "할머니");
    await addMember(db, daughter, "할머니");
    expect((await families.list(grandma)).map((f) => f.name)).toEqual([
      "아들네",
      "딸네"
    ]);
  });
});

describe("가족 구성원 관리", () => {
  it("같은 가족에게만 구성원 목록을 보여준다", async () => {
    const family = await addFamily(db, "콩이");
    const member = await addMember(db, family, "할머니");
    const { adminId: outsider } = await addFamily(db, "이웃");
    expect(await families.listMembers(member, family.familyId)).toEqual([
      {
        userId: family.adminId,
        nickname: "콩이",
        role: "admin",
        description: ""
      },
      { userId: member, nickname: "할머니", role: "member", description: "" }
    ]);
    expect(await families.listMembers(outsider, family.familyId)).toEqual([]);
  });

  it("설명은 본인과 관리자만 고친다", async () => {
    const family = await addFamily(db, "콩이");
    const { adminId, familyId } = family;
    const dad = await addMember(db, family, "아빠");
    const grandma = await addMember(db, family, "할머니");
    const { adminId: outsider } = await addFamily(db, "이웃");
    const describeAs = (actor: number, description: string) =>
      families.setDescription(actor, familyId, grandma, description);
    const description = async () =>
      (await families.listMembers(dad, familyId)).find(
        ({ userId }) => userId === grandma
      )?.description;

    expect(await describeAs(grandma, "외할머니")).toBe(true);
    for (const actor of [dad, outsider]) {
      expect(await describeAs(actor, "모르는 사람")).toBe(false);
    }
    expect(await description()).toBe("외할머니");
    expect(await describeAs(adminId, "")).toBe(true);
    expect(await description()).toBe("");
  });

  it("설명은 가족마다 따로 저장한다", async () => {
    const son = await addFamily(db, "아들");
    const daughter = await addFamily(db, "딸");
    const grandma = await addMember(db, son, "할머니");
    await addMember(db, daughter, "할머니");
    await families.setDescription(grandma, son.familyId, grandma, "친할머니");
    const [, inDaughter] = await families.listMembers(
      grandma,
      daughter.familyId
    );
    expect(inDaughter).toMatchObject({ userId: grandma, description: "" });
  });

  it("관리자만 권한을 바꾸고 내보낸다", async () => {
    const family = await addFamily(db, "콩이");
    const { adminId, familyId } = family;
    const dad = await addMember(db, family, "아빠");
    const grandma = await addMember(db, family, "할머니");
    const { adminId: outsider } = await addFamily(db, "이웃");

    for (const actor of [dad, outsider]) {
      expect(await families.setRole(actor, familyId, dad, "admin")).toBe(false);
      expect(await families.removeMember(actor, familyId, grandma)).toBe(false);
    }
    expect(await families.setRole(adminId, familyId, dad, "admin")).toBe(true);
    expect(await families.removeMember(dad, familyId, grandma)).toBe(true);
    expect(await families.list(grandma)).toEqual([]);
  });

  it("내보낸 사람은 전에 받은 링크로 다시 들어올 수 없다", async () => {
    const { adminId, familyId } = await addFamily(db, "콩이");
    const { adminId: neighbor, familyId: neighborId } = await addFamily(
      db,
      "이웃"
    );
    const token = await families.issueMemberInvite(adminId, familyId, NOW);
    const other = await families.issueMemberInvite(neighbor, neighborId, NOW);
    const grandma = await saveUser("할머니");
    await families.join(grandma, token!, NOW);

    expect(await families.removeMember(grandma, familyId, adminId)).toBe(false);
    expect(await families.findInvite(token!, NOW)).not.toBeNull();

    expect(await families.removeMember(adminId, familyId, grandma)).toBe(true);
    expect(await families.join(grandma, token!, NOW)).toBe(false);
    expect(await families.list(grandma)).toEqual([]);
    expect(await families.findInvite(other!, NOW)).not.toBeNull();
  });

  it("마지막 관리자는 내보내거나 구성원으로 바꿀 수 없다", async () => {
    const family = await addFamily(db, "콩이");
    const { adminId, familyId } = family;
    const dad = await addMember(db, family, "아빠");
    expect(await families.setRole(adminId, familyId, adminId, "member")).toBe(
      false
    );
    expect(await families.removeMember(adminId, familyId, adminId)).toBe(false);

    await families.setRole(adminId, familyId, dad, "admin");
    expect(await families.removeMember(adminId, familyId, adminId)).toBe(true);
    expect(await families.list(dad)).toHaveLength(1);
  });
});
