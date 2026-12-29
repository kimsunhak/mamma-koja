import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createRecordRepository,
  migrate,
  type RecordRepository,
} from "./repository";

const at = (iso: string) => Date.parse(`${iso}:00+09:00`);

let repository: RecordRepository;

beforeEach(() => {
  const db = new Database(":memory:");
  migrate(db);
  repository = createRecordRepository(db);
});

describe("기록 저장소", () => {
  it("네 종류의 기록을 저장한 그대로, 최신순으로 돌려준다", () => {
    const inputs = [
      {
        kind: "breast",
        startedAt: at("2026-12-29T01:00"),
        endedAt: at("2026-12-29T01:20"),
      },
      {
        kind: "bottle",
        startedAt: at("2026-12-29T04:00"),
        endedAt: at("2026-12-29T04:15"),
        milk: "expressed",
        amountMl: 90,
      },
      { kind: "sleep", startedAt: at("2026-12-29T05:00"), endedAt: null },
      { kind: "diaper", startedAt: at("2026-12-29T07:00"), contents: "both" },
    ] as const;
    const ids = inputs.map((input) => repository.create(input));

    expect(repository.listByDay("2026-12-29")).toEqual(
      inputs.map((input, index) => ({ ...input, id: ids[index] })).reverse(),
    );
  });

  it("전날부터 이어진 수면은 양쪽 날짜에, 수유는 시작한 날에만 나온다", () => {
    const sleep = repository.create({
      kind: "sleep",
      startedAt: at("2026-12-28T22:00"),
      endedAt: at("2026-12-29T03:00"),
    });
    const feeding = repository.create({
      kind: "breast",
      startedAt: at("2026-12-28T23:50"),
      endedAt: at("2026-12-29T00:10"),
    });
    const idsOn = (day: string) => repository.listByDay(day).map((r) => r.id);

    expect(idsOn("2026-12-28")).toEqual([feeding, sleep]);
    expect(idsOn("2026-12-29")).toEqual([sleep]);
    expect(idsOn("2026-12-30")).toEqual([]);
  });

  it("진행 중인 기록은 한 번만 끝낼 수 있다", () => {
    const id = repository.create({
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null,
    });
    expect(repository.listOngoing().map((r) => r.id)).toEqual([id]);

    expect(repository.finish(id, at("2026-12-29T02:00"))).toBe(true);
    expect(repository.finish(id, at("2026-12-29T09:00"))).toBe(false);

    expect(repository.listOngoing()).toEqual([]);
    expect(repository.latest().sleep).toMatchObject({
      endedAt: at("2026-12-29T02:00"),
    });
  });

  it("고치고 지운다", () => {
    const id = repository.create({
      kind: "diaper",
      startedAt: at("2026-12-29T01:00"),
      contents: "pee",
    });
    const changed = {
      kind: "diaper",
      startedAt: at("2026-12-29T01:30"),
      contents: "poop",
    } as const;

    expect(repository.update(id, changed)).toBe(true);
    expect(repository.listByDay("2026-12-29")).toEqual([{ ...changed, id }]);

    repository.remove(id);
    expect(repository.listByDay("2026-12-29")).toEqual([]);
    expect(repository.update(id, changed)).toBe(false);
  });

  it("마지막 수유는 모유와 분유를 함께 본다", () => {
    expect(repository.latest()).toEqual({
      feeding: null,
      sleep: null,
      diaper: null,
    });
    repository.create({
      kind: "breast",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null,
    });
    const bottle = repository.create({
      kind: "bottle",
      startedAt: at("2026-12-29T04:00"),
      endedAt: null,
      milk: "formula",
      amountMl: 100,
    });
    expect(repository.latest().feeding?.id).toBe(bottle);
  });
});
