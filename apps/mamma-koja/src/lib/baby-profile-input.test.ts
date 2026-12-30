import { describe, expect, it } from "vitest";
import { parseBabyProfileInput } from "./baby-profile-input";

const TODAY = "2026-12-30";
const valid = { name: "콩이", birthDate: "2026-10-17" };

describe("아기 정보 검증", () => {
  it("이름 앞뒤 공백을 지운다", () => {
    expect(parseBabyProfileInput({ ...valid, name: "  콩이 " }, TODAY)).toEqual(
      { ok: true, profile: valid }
    );
  });

  it("오늘 태어난 아기도 저장할 수 있다", () => {
    expect(
      parseBabyProfileInput({ ...valid, birthDate: TODAY }, TODAY).ok
    ).toBe(true);
  });

  it.each([
    ["빈 이름", { ...valid, name: "   " }, "이름을 입력해 주세요."],
    [
      "너무 긴 이름",
      { ...valid, name: "가".repeat(21) },
      "이름은 20자 이하로 입력해 주세요."
    ],
    [
      "고르지 않은 생일",
      { ...valid, birthDate: null },
      "생년월일을 골라 주세요."
    ],
    [
      "없는 날짜",
      { ...valid, birthDate: "2026-02-30" },
      "생년월일을 골라 주세요."
    ],
    [
      "아직 오지 않은 날",
      { ...valid, birthDate: "2026-12-31" },
      "생년월일이 아직 오지 않은 날이에요."
    ]
  ])("%s은 안내와 함께 거절한다", (_, raw, message) => {
    expect(parseBabyProfileInput(raw, TODAY)).toEqual({ ok: false, message });
  });
});
