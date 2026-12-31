import { describe, expect, it } from "vitest";
import { MINUTE_MS } from "./time";
import { parseFinishInput, parseRecordInput } from "./record-input";

const now = Date.parse("2026-12-29T15:00:00+09:00");
const ago = (minutes: number) => now - minutes * MINUTE_MS;

function messageOf(raw: unknown): string {
  const result = parseRecordInput(raw, now);
  if (result.ok) throw new Error("거절되어야 하는 입력이 통과했다");
  return result.message;
}

describe("기록 입력 검증", () => {
  it.each([
    { kind: "breast", startedAt: ago(20), endedAt: ago(5) },
    { kind: "breast", startedAt: ago(20), endedAt: null },
    {
      kind: "formula",
      startedAt: ago(20),
      endedAt: ago(5),
      amountMl: 120
    },
    { kind: "expressed", startedAt: ago(20), endedAt: null, amountMl: 500 },
    { kind: "pumping", startedAt: ago(20), amountMl: 1000 },
    { kind: "sleep", startedAt: ago(600), endedAt: null },
    { kind: "diaper", startedAt: ago(1), contents: "both" }
  ])("올바른 $kind 기록을 받는다", (raw) => {
    expect(parseRecordInput(raw, now)).toEqual({ ok: true, input: raw });
  });

  it("휴대폰 시계가 1분 빨라도 받는다", () => {
    const raw = { kind: "diaper", startedAt: ago(-1), contents: "pee" };
    expect(parseRecordInput(raw, now).ok).toBe(true);
  });

  it("미래 시각을 거절한다", () => {
    expect(
      messageOf({ kind: "sleep", startedAt: ago(-60), endedAt: null })
    ).toContain("아직 오지 않은 시각");
    expect(
      messageOf({ kind: "sleep", startedAt: ago(60), endedAt: ago(-60) })
    ).toContain("아직 오지 않았어요");
  });

  it("시작보다 이른 끝 시각을 거절한다", () => {
    expect(
      messageOf({ kind: "breast", startedAt: ago(10), endedAt: ago(20) })
    ).toContain("시작보다 빨라요");
  });

  it.each([null, 0, 1001])("짠 양 %s 를 거절한다", (amountMl) => {
    expect(
      messageOf({ kind: "pumping", startedAt: ago(10), amountMl })
    ).toContain("짠 양");
  });

  it.each([null, 0, 501])("분유 양 %s 를 거절한다", (amountMl) => {
    expect(
      messageOf({
        kind: "formula",
        startedAt: ago(10),
        endedAt: null,
        amountMl
      })
    ).toContain("먹은 양");
  });

  it("소변·대변을 고르지 않은 기저귀를 거절한다", () => {
    expect(messageOf({ kind: "diaper", startedAt: ago(1) })).toContain(
      "골라 주세요"
    );
  });
});

describe("끝내기 입력 검증", () => {
  it.each([{}, { amountMl: 90 }])("%o 을 받는다", (raw) => {
    expect(parseFinishInput(raw)).toEqual({ ok: true, input: raw });
  });

  it.each([{ amountMl: 0 }, { amountMl: 501 }, { amountMl: "90" }, null])(
    "%o 을 거절한다",
    (raw) => {
      expect(parseFinishInput(raw).ok).toBe(false);
    }
  );
});
