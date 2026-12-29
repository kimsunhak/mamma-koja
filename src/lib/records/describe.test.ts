import { describe, expect, it } from "vitest";
import { recordTime, recordTitle } from "./describe";

const at = (iso: string) => Date.parse(`${iso}:00+09:00`);

describe("기록 설명", () => {
  it("분유·유축과 기저귀는 세부 내용을 제목에 담는다", () => {
    expect(
      recordTitle({
        id: 1,
        kind: "bottle",
        startedAt: 1,
        endedAt: 2,
        milk: "expressed",
        amountMl: 90,
      }),
    ).toBe("유축 90ml");
    expect(
      recordTitle({ id: 1, kind: "diaper", startedAt: 1, contents: "both" }),
    ).toBe("기저귀 소변·대변");
  });

  it("다른 날에 시작한 수면에는 날짜를 붙인다", () => {
    const sleep = {
      id: 1,
      kind: "sleep",
      startedAt: at("2026-12-28T22:00"),
      endedAt: at("2026-12-29T03:30"),
    } as const;
    expect(recordTime(sleep, "2026-12-29")).toBe(
      "12월 28일 오후 10:00 ~ 오전 3:30 (5시간 30분)",
    );
  });

  it("진행 중인 기록은 시작 시각만 보여준다", () => {
    expect(
      recordTime(
        {
          id: 1,
          kind: "breast",
          startedAt: at("2026-12-29T12:05"),
          endedAt: null,
        },
        "2026-12-29",
      ),
    ).toBe("오후 12:05부터");
  });
});
