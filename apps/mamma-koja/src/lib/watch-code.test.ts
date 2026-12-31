import { describe, expect, it } from "vitest";
import { parseWatchCode } from "./watch-code";

describe("워치 연결 숫자", () => {
  it("앞자리가 0이어도 그대로 받는다", () => {
    expect(parseWatchCode("004210")).toEqual({ ok: true, code: "004210" });
  });

  it.each(["", "12345", "1234567", "12a456", 123456, null])(
    "%s 은 안내와 함께 거절한다",
    (raw) => {
      expect(parseWatchCode(raw)).toEqual({
        ok: false,
        message: "워치에 보이는 숫자 6자리를 넣어 주세요."
      });
    }
  );
});
