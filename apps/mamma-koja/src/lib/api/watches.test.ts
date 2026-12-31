import type { Pool } from "pg";
import { beforeEach, describe, expect, it } from "vitest";
import { MINUTE_MS } from "@/lib/time";
import { addFamily, NOW, openTestDatabase } from "./test-database";
import { createWatchRepository, type WatchRepository } from "./watches";

let db: Pool;
let watches: WatchRepository;
let mom: number;
let stranger: number;

beforeEach(async () => {
  db = await openTestDatabase();
  watches = createWatchRepository(db);
  mom = (await addFamily(db, "콩이")).adminId;
  stranger = (await addFamily(db, "딸기")).adminId;
});

async function startPairing(now = NOW) {
  const pairing = await watches.startPairing(now);
  if (!pairing) throw new Error("연결을 시작하지 못했다");
  return pairing;
}

/** 기다리는 워치의 숫자가 아닌 숫자 */
function wrongCode(code: string): string {
  return code === "000000" ? "000001" : "000000";
}

describe("워치 연결", () => {
  it("숫자를 넣기 전에는 쓸 수 없고, 넣은 사람의 워치가 된다", async () => {
    const { code, token } = await startPairing();
    expect(code).toMatch(/^\d{6}$/);
    expect(await watches.findUserId(token)).toBeNull();

    expect(await watches.connect(mom, code, NOW)).toBe("connected");
    expect(await watches.findUserId(token)).toBe(mom);
    expect(await watches.list(mom)).toEqual([
      { id: expect.any(Number), connectedAt: NOW }
    ]);
    expect(await watches.list(stranger)).toEqual([]);
  });

  it("한 번 쓴 숫자는 다시 쓸 수 없다", async () => {
    const { code, token } = await startPairing();
    await watches.connect(mom, code, NOW);
    expect(await watches.connect(stranger, code, NOW)).toBe("wrong-code");
    expect(await watches.findUserId(token)).toBe(mom);
  });

  it("10분이 지난 숫자는 쓸 수 없다", async () => {
    const { code, expiresAt } = await startPairing();
    expect(expiresAt).toBe(NOW + 10 * MINUTE_MS);
    expect(await watches.connect(mom, code, expiresAt)).toBe("wrong-code");
  });

  it("5번 틀리면 맞는 숫자도 막고, 10분이 지나면 다시 받는다", async () => {
    const { code } = await startPairing();
    for (let count = 0; count < 5; count += 1) {
      expect(await watches.connect(mom, wrongCode(code), NOW)).toBe(
        "wrong-code"
      );
    }
    expect(await watches.connect(mom, code, NOW)).toBe("blocked");
    expect(await watches.connect(stranger, code, NOW)).toBe("connected");

    const later = NOW + 10 * MINUTE_MS;
    const next = await startPairing(later);
    expect(await watches.connect(mom, next.code, later)).toBe("connected");
  });

  it("기다리는 워치는 20개까지만 받고, 기간이 지난 것은 세지 않는다", async () => {
    for (let count = 0; count < 20; count += 1) await startPairing();
    expect(await watches.startPairing(NOW)).toBeNull();
    expect(await watches.startPairing(NOW + 10 * MINUTE_MS)).not.toBeNull();
  });

  it("자기 워치만 끊을 수 있고, 끊으면 바로 쓸 수 없다", async () => {
    const { code, token } = await startPairing();
    await watches.connect(mom, code, NOW);
    const [watch] = await watches.list(mom);
    await watches.disconnect(stranger, watch!.id);
    expect(await watches.findUserId(token)).toBe(mom);
    await watches.disconnect(mom, watch!.id);
    expect(await watches.findUserId(token)).toBeNull();
  });

  it("열쇠 원문을 데이터베이스에 남기지 않는다", async () => {
    const waiting = await startPairing();
    const connected = await startPairing();
    await watches.connect(mom, connected.code, NOW);
    const pairings = await db.query("SELECT * FROM watch_pairings");
    const saved = await db.query("SELECT * FROM watches");
    expect(pairings.rows).toHaveLength(1);
    expect(saved.rows).toHaveLength(1);
    const stored = JSON.stringify([pairings.rows, saved.rows]);
    expect(stored).not.toContain(waiting.token);
    expect(stored).not.toContain(connected.token);
  });
});
