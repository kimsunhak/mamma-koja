import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import {
  type BabyProfileRepository,
  createBabyProfileRepository,
  migrateBabyProfile
} from "./baby-profile";

let db: Database.Database;
let repository: BabyProfileRepository;

beforeEach(() => {
  db = new Database(":memory:");
  migrateBabyProfile(db);
  repository = createBabyProfileRepository(db);
});

describe("아기 정보 저장소", () => {
  it("저장하기 전에는 비어 있다", () => {
    expect(repository.find()).toBeNull();
  });

  it("다시 저장하면 이전 정보를 바꾼다", () => {
    repository.save({ name: "콩이", birthDate: "2026-10-17" });
    repository.save({ name: "서아", birthDate: "2026-10-18" });
    expect(repository.find()).toEqual({
      name: "서아",
      birthDate: "2026-10-18"
    });
  });

  it("앱을 다시 켜도 저장한 정보가 남는다", () => {
    const profile = { name: "콩이", birthDate: "2026-10-17" };
    repository.save(profile);
    migrateBabyProfile(db);
    expect(createBabyProfileRepository(db).find()).toEqual(profile);
  });
});
