import { type Client, createClient } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { createBabyRepository } from "./babies";
import { importLocalRecords } from "./import-local-records";
import { createRecordRepository } from "./records";
import { addFamily, openTestDatabase } from "./test-database";

let source: Client;
let target: Client;

beforeEach(async () => {
  target = await openTestDatabase();
  source = createClient({ url: ":memory:" });
  await source.executeMultiple(`
    CREATE TABLE babies (id INTEGER PRIMARY KEY, name TEXT, birth_date TEXT);
    CREATE TABLE records (
      id INTEGER PRIMARY KEY, kind TEXT, started_at INTEGER, ended_at INTEGER,
      milk TEXT, amount_ml INTEGER, contents TEXT, baby_id INTEGER
    );
    INSERT INTO babies VALUES (3, '콩이', '2026-10-17'), (5, '팥이', '2026-10-18');
    INSERT INTO records VALUES
      (1, 'bottle', 1000, 2000, 'formula', 80, NULL, 3),
      (2, 'sleep', 3000, NULL, NULL, NULL, NULL, 3),
      (3, 'diaper', 4000, NULL, NULL, NULL, 'poop', 5);
  `);
});

describe("기존 기록 옮기기", () => {
  it("아기와 기록을 그대로 옮긴다", async () => {
    const { adminId } = await addFamily(target, "콩이");
    expect(await importLocalRecords(source, target)).toEqual({
      ok: true,
      familyName: "콩이네",
      babies: 2,
      records: 3
    });

    const [kong, pat] = await createBabyRepository(target).list(adminId);
    expect([kong!.name, pat!.name]).toEqual(["콩이", "팥이"]);
    const records = createRecordRepository(target);
    expect(await records.latest(adminId, kong!.id)).toMatchObject({
      feeding: {
        startedAt: 1000,
        endedAt: 2000,
        milk: "formula",
        amountMl: 80
      },
      sleep: { startedAt: 3000, endedAt: null },
      diaper: null
    });
    expect((await records.latest(adminId, pat!.id)).diaper).toMatchObject({
      contents: "poop"
    });
  });

  it("두 번 옮기지 않는다", async () => {
    await addFamily(target, "콩이");
    await importLocalRecords(source, target);
    expect(await importLocalRecords(source, target)).toMatchObject({
      ok: false
    });
    const { rows } = await target.execute("SELECT count(*) AS n FROM records");
    expect(rows[0]!.n).toBe(3);
  });

  it("옮길 가족을 정할 수 없으면 아무것도 넣지 않는다", async () => {
    expect((await importLocalRecords(source, target)).ok).toBe(false);
    await addFamily(target, "콩이");
    await addFamily(target, "이웃");
    expect((await importLocalRecords(source, target)).ok).toBe(false);
    const { rows } = await target.execute("SELECT 1 FROM babies");
    expect(rows).toEqual([]);
  });

  it("중간에 실패하면 모두 되돌린다", async () => {
    await addFamily(target, "콩이");
    await source.execute("UPDATE records SET kind = '모름' WHERE id = 3");
    await expect(importLocalRecords(source, target)).rejects.toThrow();
    const { rows } = await target.execute("SELECT 1 FROM babies");
    expect(rows).toEqual([]);
  });
});
