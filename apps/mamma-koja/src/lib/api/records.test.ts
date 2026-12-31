import type { Pool } from "pg";
import { beforeEach, describe, expect, it } from "vitest";
import type { RecordInput } from "@/lib/record-input";
import { createBabyRepository } from "./babies";
import { createRecordRepository, type RecordRepository } from "./records";
import { addFamily, addMember, openTestDatabase } from "./test-database";

const at = (iso: string) => Date.parse(`${iso}:00+09:00`);

let db: Pool;
let repository: RecordRepository;
let user: number;
let outsider: number;
let baby: number;
let sibling: number;

/** 저장하지 못하면 테스트를 바로 멈춘다. */
async function create(babyId: number, input: RecordInput): Promise<number> {
  const id = await repository.create(user, babyId, input);
  if (id === null) throw new Error("기록하지 못했다");
  return id;
}

beforeEach(async () => {
  db = await openTestDatabase();
  repository = createRecordRepository(db);
  const family = await addFamily(db, "콩이");
  user = await addMember(db, family, "할머니");
  outsider = (await addFamily(db, "이웃")).adminId;
  const babies = createBabyRepository(db);
  await babies.add(user, family.familyId, {
    name: "콩이",
    birthDate: "2026-10-17"
  });
  await babies.add(user, family.familyId, {
    name: "팥이",
    birthDate: "2026-10-17"
  });
  const [first, second] = await babies.list(user);
  baby = first!.id;
  sibling = second!.id;
});

describe("기록 저장소", () => {
  it("모든 종류의 기록을 저장한 그대로, 최신순으로 돌려준다", async () => {
    const inputs = [
      {
        kind: "breast",
        startedAt: at("2026-12-29T01:00"),
        endedAt: at("2026-12-29T01:20")
      },
      {
        kind: "expressed",
        startedAt: at("2026-12-29T03:00"),
        endedAt: at("2026-12-29T03:15"),
        amountMl: 90
      },
      {
        kind: "formula",
        startedAt: at("2026-12-29T04:00"),
        endedAt: null,
        amountMl: 120
      },
      { kind: "pumping", startedAt: at("2026-12-29T04:30"), amountMl: 150 },
      { kind: "sleep", startedAt: at("2026-12-29T05:00"), endedAt: null },
      { kind: "diaper", startedAt: at("2026-12-29T07:00"), contents: "both" }
    ] as const;
    const ids: number[] = [];
    for (const input of inputs) ids.push(await create(baby, input));

    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual(
      inputs.map((input, index) => ({ ...input, id: ids[index] })).reverse()
    );
  });

  it("전날부터 이어진 수면은 양쪽 날짜에, 수유는 시작한 날에만 나온다", async () => {
    const sleep = await create(baby, {
      kind: "sleep",
      startedAt: at("2026-12-28T22:00"),
      endedAt: at("2026-12-29T03:00")
    });
    const feeding = await create(baby, {
      kind: "breast",
      startedAt: at("2026-12-28T23:50"),
      endedAt: at("2026-12-29T00:10")
    });
    const idsOn = async (day: string) =>
      (await repository.listByDay(user, baby, day)).map((r) => r.id);

    expect(await idsOn("2026-12-28")).toEqual([feeding, sleep]);
    expect(await idsOn("2026-12-29")).toEqual([sleep]);
    expect(await idsOn("2026-12-30")).toEqual([]);
  });

  it("진행 중인 기록은 한 번만 끝낼 수 있다", async () => {
    const id = await create(baby, {
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    });
    expect((await repository.listOngoing(user, baby)).map((r) => r.id)).toEqual(
      [id]
    );

    expect(await repository.finish(user, id, at("2026-12-29T02:00"))).toBe(
      true
    );
    expect(await repository.finish(user, id, at("2026-12-29T09:00"))).toBe(
      false
    );

    expect(await repository.listOngoing(user, baby)).toEqual([]);
    expect((await repository.latest(user, baby)).sleep).toMatchObject({
      endedAt: at("2026-12-29T02:00")
    });
  });

  it("고치고 지운다", async () => {
    const id = await create(baby, {
      kind: "diaper",
      startedAt: at("2026-12-29T01:00"),
      contents: "pee"
    });
    const changed = {
      kind: "diaper",
      startedAt: at("2026-12-29T01:30"),
      contents: "poop"
    } as const;

    expect(await repository.update(user, id, changed)).toBe(true);
    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual([
      { ...changed, id }
    ]);

    await repository.remove(user, id);
    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual([]);
    expect(await repository.update(user, id, changed)).toBe(false);
  });

  it("마지막 수유는 모유와 분유를 함께 본다", async () => {
    expect(await repository.latest(user, baby)).toEqual({
      feeding: null,
      sleep: null,
      diaper: null
    });
    await create(baby, {
      kind: "breast",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    });
    const bottle = await create(baby, {
      kind: "formula",
      startedAt: at("2026-12-29T04:00"),
      endedAt: null,
      amountMl: 100
    });
    expect((await repository.latest(user, baby)).feeding?.id).toBe(bottle);
  });

  it("유축은 수유나 진행 중인 기록으로 보지 않는다", async () => {
    const id = await create(baby, {
      kind: "pumping",
      startedAt: at("2026-12-29T04:00"),
      amountMl: 150
    });
    expect((await repository.latest(user, baby)).feeding).toBeNull();
    expect(await repository.listOngoing(user, baby)).toEqual([]);
    expect(await repository.finish(user, id, at("2026-12-29T05:00"))).toBe(
      false
    );
  });

  it("분유수유로 잘못 적은 기록을 유축수유로 고친다", async () => {
    const feeding = {
      startedAt: at("2026-12-29T04:00"),
      endedAt: at("2026-12-29T04:15"),
      amountMl: 90
    };
    const id = await create(baby, { kind: "formula", ...feeding });
    const changed = { kind: "expressed", ...feeding } as const;
    expect(await repository.update(user, id, changed)).toBe(true);
    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual([
      { ...changed, id }
    ]);
  });

  it("같은 기록을 다시 보내면 한 번만 저장한다", async () => {
    const formula = {
      kind: "formula",
      startedAt: at("2026-12-29T04:00"),
      endedAt: null,
      amountMl: 120
    } as const;
    const id = await repository.createOnce(user, baby, formula);
    expect(id).not.toBeNull();
    expect(await repository.createOnce(user, baby, formula)).toBe(id);

    const others = [
      await repository.createOnce(user, sibling, formula),
      await repository.createOnce(user, baby, {
        ...formula,
        kind: "expressed"
      }),
      await repository.createOnce(user, baby, {
        ...formula,
        startedAt: formula.startedAt + 1
      })
    ];
    expect(new Set([id, ...others]).size).toBe(4);
    expect(await repository.createOnce(outsider, baby, formula)).toBeNull();
  });

  it("끝낼 때 젖병 수유만 실제 먹은 양으로 바꾼다", async () => {
    const startedAt = at("2026-12-29T04:00");
    const endedAt = at("2026-12-29T04:20");
    const formula = { kind: "formula", startedAt, amountMl: 120 } as const;
    const breast = { kind: "breast", startedAt } as const;
    const less = await create(baby, { ...formula, endedAt: null });
    const same = await create(sibling, { ...formula, endedAt: null });
    const nursed = await create(baby, { ...breast, endedAt: null });

    expect(await repository.finish(user, less, endedAt, 90)).toBe(true);
    expect(await repository.finish(user, same, endedAt)).toBe(true);
    expect(await repository.finish(user, nursed, endedAt, 90)).toBe(true);
    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual([
      { ...breast, id: nursed, endedAt },
      { ...formula, id: less, endedAt, amountMl: 90 }
    ]);
    expect(await repository.listByDay(user, sibling, "2026-12-29")).toEqual([
      { ...formula, id: same, endedAt }
    ]);
    const { rows } = await db.query(
      "SELECT amount_ml FROM records WHERE id = $1",
      [nursed]
    );
    expect(rows).toEqual([{ amount_ml: null }]);
  });

  it("다른 아기의 기록과 섞이지 않는다", async () => {
    const sleep = {
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    } as const;
    const id = await create(baby, sleep);
    const siblingId = await create(sibling, {
      ...sleep,
      startedAt: at("2026-12-29T02:00")
    });

    for (const [owner, expected] of [
      [baby, id],
      [sibling, siblingId]
    ] as const) {
      const ids = (records: { id: number }[]) => records.map((r) => r.id);
      expect(
        ids(await repository.listByDay(user, owner, "2026-12-29"))
      ).toEqual([expected]);
      expect(ids(await repository.listOngoing(user, owner))).toEqual([
        expected
      ]);
      expect((await repository.latest(user, owner)).sleep?.id).toBe(expected);
      expect((await repository.countByBaby(user)).get(owner)).toBe(1);
    }
  });

  it("다른 가족은 기록을 보거나 바꿀 수 없다", async () => {
    const sleep = {
      kind: "sleep",
      startedAt: at("2026-12-29T01:00"),
      endedAt: null
    } as const;
    const id = await create(baby, sleep);

    expect(await repository.create(outsider, baby, sleep)).toBeNull();
    expect(await repository.update(outsider, id, sleep)).toBe(false);
    expect(await repository.finish(outsider, id, sleep.startedAt)).toBe(false);
    await repository.remove(outsider, id);
    expect(await repository.listByDay(outsider, baby, "2026-12-29")).toEqual(
      []
    );
    expect(await repository.listOngoing(outsider, baby)).toEqual([]);
    expect((await repository.latest(outsider, baby)).sleep).toBeNull();
    expect((await repository.countByBaby(outsider)).size).toBe(0);

    expect(await repository.listByDay(user, baby, "2026-12-29")).toEqual([
      { ...sleep, id }
    ]);
  });
});
