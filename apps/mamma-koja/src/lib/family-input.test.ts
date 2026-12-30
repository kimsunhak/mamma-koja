import { expect, it } from "vitest";
import { parseFamilyName } from "./family-input";

it("가족 이름의 앞뒤 빈칸을 지운다", () => {
  expect(parseFamilyName(" 콩이네 ")).toEqual({ ok: true, name: "콩이네" });
});

it.each([
  ["  ", "가족 이름을 입력해 주세요."],
  ["가".repeat(21), "가족 이름은 20자 이하로 입력해 주세요."]
])("쓸 수 없는 이름 %j 을 안내한다", (raw, message) => {
  expect(parseFamilyName(raw)).toEqual({ ok: false, message });
});
