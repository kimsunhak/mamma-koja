import type { Pool } from "pg";
import { beforeEach, describe, expect, it } from "vitest";
import { type BabyRepository, createBabyRepository } from "./babies";
import {
  type BabyPhotoRepository,
  createBabyPhotoRepository
} from "./baby-photos";
import { addFamily, addMember, openTestDatabase } from "./test-database";

const FIRST = Buffer.from([0xff, 0xd8, 0xff, 1]);
const SECOND = Buffer.from([0xff, 0xd8, 0xff, 2]);

let db: Pool;
let babies: BabyRepository;
let photos: BabyPhotoRepository;
let adminId: number;
let grandma: number;
let outsider: number;
let babyId: number;

beforeEach(async () => {
  db = await openTestDatabase();
  babies = createBabyRepository(db);
  photos = createBabyPhotoRepository(db);
  const family = await addFamily(db, "콩이");
  adminId = family.adminId;
  grandma = await addMember(db, family, "할머니");
  outsider = (await addFamily(db, "이웃")).adminId;
  for (const name of ["콩이", "팥이"]) {
    await babies.add(adminId, family.familyId, {
      name,
      birthDate: "2026-10-17"
    });
  }
  babyId = (await babies.list(adminId))[0]!.id;
});

async function photoIds() {
  return (await babies.list(adminId)).map((baby) => baby.photoId);
}

describe("아기 사진 저장소", () => {
  it("구성원이 올린 사진을 같은 가족이 본다", async () => {
    expect(await photoIds()).toEqual([null, null]);
    expect(await photos.save(grandma, babyId, FIRST)).toBe(true);
    const [photoId, otherPhotoId] = await photoIds();
    expect(otherPhotoId).toBeNull();
    expect(await photos.find(adminId, photoId!)).toEqual(FIRST);
  });

  it("사진을 바꾸면 새 번호를 쓰고 옛 사진은 남기지 않는다", async () => {
    await photos.save(adminId, babyId, FIRST);
    const [firstId] = await photoIds();
    await photos.save(adminId, babyId, SECOND);
    const [secondId] = await photoIds();
    expect(secondId).not.toBe(firstId);
    expect(await photos.find(adminId, firstId!)).toBeNull();
    expect(await photos.find(adminId, secondId!)).toEqual(SECOND);
  });

  it("다른 가족은 사진을 보거나 바꾸거나 지울 수 없다", async () => {
    expect(await photos.save(outsider, babyId, FIRST)).toBe(false);
    expect(await photoIds()).toEqual([null, null]);

    await photos.save(adminId, babyId, FIRST);
    const [photoId] = await photoIds();
    expect(await photos.find(outsider, photoId!)).toBeNull();
    expect(await photos.save(outsider, babyId, SECOND)).toBe(false);
    await photos.remove(outsider, babyId);
    expect(await photos.find(adminId, photoId!)).toEqual(FIRST);
  });

  it("사진만 지우면 아기는 남는다", async () => {
    await photos.save(adminId, babyId, FIRST);
    await photos.remove(grandma, babyId);
    expect(await photoIds()).toEqual([null, null]);
  });

  it("아기를 지우면 사진도 지운다", async () => {
    await photos.save(adminId, babyId, FIRST);
    expect(await babies.remove(adminId, babyId)).toBe(true);
    const { rows } = await db.query("SELECT 1 FROM baby_photos");
    expect(rows).toEqual([]);
  });
});
