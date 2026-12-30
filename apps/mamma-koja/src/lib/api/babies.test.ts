import type { Client } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { type BabyRepository, createBabyRepository } from "./babies";
import { createRecordRepository } from "./records";
import { addFamily, addMember, NOW, openTestDatabase } from "./test-database";

const KONG = { name: "콩이", birthDate: "2026-10-17" };
const PAT = { name: "팥이", birthDate: "2026-10-18" };
const DIAPER = { kind: "diaper", startedAt: NOW, contents: "pee" } as const;

let db: Client;
let babies: BabyRepository;
let family: { adminId: number; familyId: string };
let grandma: number;
let outsider: number;

beforeEach(async () => {
  db = await openTestDatabase();
  babies = createBabyRepository(db);
  family = await addFamily(db, "콩이");
  grandma = await addMember(db, family, "할머니");
  outsider = (await addFamily(db, "이웃")).adminId;
});

async function addBabies() {
  const { adminId, familyId } = family;
  await babies.add(adminId, familyId, KONG);
  await babies.add(adminId, familyId, PAT);
  const [kong, pat] = await babies.list(adminId);
  return { kong: kong!, pat: pat! };
}

describe("아기 저장소", () => {
  it("같은 가족은 추가한 순서대로 보고, 다른 가족은 보지 못한다", async () => {
    const { kong, pat } = await addBabies();
    expect(kong).toEqual({ ...KONG, id: kong.id, familyId: family.familyId });
    expect(await babies.list(grandma)).toEqual([kong, pat]);
    expect(await babies.list(outsider)).toEqual([]);
  });

  it("다른 가족에는 아기를 추가하거나 고칠 수 없다", async () => {
    const { kong } = await addBabies();
    expect(await babies.add(outsider, family.familyId, PAT)).toBe(false);
    expect(await babies.update(outsider, kong.id, PAT)).toBe(false);
    expect(await babies.list(grandma)).toHaveLength(2);
    expect((await babies.list(grandma))[0]).toEqual(kong);
  });

  it("구성원도 아기 정보를 고칠 수 있다", async () => {
    const { kong } = await addBabies();
    const changed = { name: "서아", birthDate: "2026-10-19" };
    expect(await babies.update(grandma, kong.id, changed)).toBe(true);
    expect((await babies.list(grandma))[0]).toMatchObject(changed);
  });

  it("외래 키를 검사하지 않아도 아기를 지우면 그 아기의 기록만 함께 지운다", async () => {
    await db.execute("PRAGMA foreign_keys = OFF");
    const { kong, pat } = await addBabies();
    const records = createRecordRepository(db);
    await records.create(grandma, kong.id, DIAPER);
    await records.create(grandma, pat.id, DIAPER);

    expect(await babies.remove(family.adminId, pat.id)).toBe(true);
    expect(await babies.list(grandma)).toEqual([kong]);
    const { rows } = await db.execute("SELECT baby_id FROM records");
    expect(rows.map((row) => row.baby_id)).toEqual([kong.id]);
  });

  it("구성원과 다른 가족은 아기를 지울 수 없다", async () => {
    const { pat } = await addBabies();
    expect(await babies.remove(grandma, pat.id)).toBe(false);
    expect(await babies.remove(outsider, pat.id)).toBe(false);
    expect(await babies.list(grandma)).toHaveLength(2);
  });

  it("가족의 마지막 아기는 지울 수 없다", async () => {
    const { kong, pat } = await addBabies();
    await babies.remove(family.adminId, pat.id);
    expect(await babies.remove(family.adminId, kong.id)).toBe(false);
    expect(await babies.list(grandma)).toEqual([kong]);
  });
});
