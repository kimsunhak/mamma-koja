import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import { createBabyRepository, migrateBabies } from "./babies";
import {
  createRecordRepository,
  migrateRecords,
  type RecordRepository
} from "./records";

const at = (iso: string) => Date.parse(`${iso}:00+09:00`);

let repository: RecordRepository;
let baby: number;
let sibling: number;

beforeEach(() => {
  const db = new Database(":memory:");
  migrateBabies(db);
  migrateRecords(db);
  repository = createRecordRepository(db);
  const babies = createBabyRepository(db);
  baby = babies.add({ name: "콩이", birthDate: "2026-10-17" });
  sibling = babies.add({ name: "팥이", birthDate: "2026-10-17" });
});

describe("기록 저장소", () => {
  it("네 종류의 기록을 저장한 그대로, 최신순으로 돌려준다", () => {
    const inputs = [
      {
        kind: "breast",
        startedAt: at("2026-12-29T01:00"),
        endedAt: at("2026-12-29T01:20")
      },
      {
        kind: "bottle",
        startedAt: at("2026-12-29T04:00"),
        endedAt: at("2026-12-29T04:15"),
        milk: "expressed",
        amountMl: 90
      },
      { kind: "sleep", startedAt: at("2026-12-29T05:00"), endedAt: null },
      { kind: "diaper", startedAt: at("2026-12-29T07:00"), contents: "both" }
    ] as const;
    const ids = inputs.map((input) => repository.create(baby, input));

    expect(repository.listByDay(baby, "2026-12-29")).toEqual(
      inputs.map((input, index) => ({ ...input, id: ids[index] })).reverse()
    );
  });

  it("전날부터 이어진 수면은 양쪽 날짜에, 수유는 시작한 날에만 나온다", () => {
    const sleep = repository.create(baby, {
      kind: "sleep",
      startedAt: at("2026-12-28T22:00"),
      endedAt: at("2026-12-29T03:00")
    });
    const feeding = repository.create(baby, {
      kind: "breast",
      startedAt: at("2026-12-28T23:50"),
      endedAt: at("2026-12-29T00:10")
    });
    const idsOn = (day: string) =>
      repository.listByDay(baby, day).map((r) => r.id);

    expect(idsOn("2026-12-28")).toEqual([feeding, sleep]);
    expect(idsOn("2026-12-29")).toEqual([sleep]);
    expect(idsOn("2026-12-30")).toEqual([]);
  });

  it("진행 중인 기록은 한 번만 끝낼 수 있다", () => {
    const id = repository.create(baby, {
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    });
    expect(repository.listOngoing(baby).map((r) => r.id)).toEqual([id]);

    expect(repository.finish(id, at("2026-12-29T02:00"))).toBe(true);
    expect(repository.finish(id, at("2026-12-29T09:00"))).toBe(false);

    expect(repository.listOngoing(baby)).toEqual([]);
    expect(repository.latest(baby).sleep).toMatchObject({
      endedAt: at("2026-12-29T02:00")
    });
  });

  it("고치고 지운다", () => {
    const id = repository.create(baby, {
      kind: "diaper",
      startedAt: at("2026-12-29T01:00"),
      contents: "pee"
    });
    const changed = {
      kind: "diaper",
      startedAt: at("2026-12-29T01:30"),
      contents: "poop"
    } as const;

    expect(repository.update(id, changed)).toBe(true);
    expect(repository.listByDay(baby, "2026-12-29")).toEqual([
      { ...changed, id }
    ]);

    repository.remove(id);
    expect(repository.listByDay(baby, "2026-12-29")).toEqual([]);
    expect(repository.update(id, changed)).toBe(false);
  });

  it("마지막 수유는 모유와 분유를 함께 본다", () => {
    expect(repository.latest(baby)).toEqual({
      feeding: null,
      sleep: null,
      diaper: null
    });
    repository.create(baby, {
      kind: "breast",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    });
    const bottle = repository.create(baby, {
      kind: "bottle",
      startedAt: at("2026-12-29T04:00"),
      endedAt: null,
      milk: "formula",
      amountMl: 100
    });
    expect(repository.latest(baby).feeding?.id).toBe(bottle);
  });

  it("다른 아기의 기록과 섞이지 않는다", () => {
    const sleep = {
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    } as const;
    const id = repository.create(baby, sleep);
    const siblingId = repository.create(sibling, {
      ...sleep,
      startedAt: at("2026-12-29T02:00")
    });

    for (const [owner, expected] of [
      [baby, id],
      [sibling, siblingId]
    ] as const) {
      const ids = (records: { id: number }[]) => records.map((r) => r.id);
      expect(ids(repository.listByDay(owner, "2026-12-29"))).toEqual([
        expected
      ]);
      expect(ids(repository.listOngoing(owner))).toEqual([expected]);
      expect(repository.latest(owner).sleep?.id).toBe(expected);
      expect(repository.count(owner)).toBe(1);
    }
  });
});
