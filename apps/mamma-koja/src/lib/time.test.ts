import { describe, expect, it } from "vitest";
import {
  dayRange,
  formatClock,
  formatDate,
  formatDateWithYear,
  formatDuration,
  formatMonth,
  formatRelativeDate,
  fromClockParts,
  isDateKey,
  MINUTE_MS,
  monthGrid,
  shiftDateKey,
  shiftMonthKey,
  toClockParts,
  toDateKey,
  withYear
} from "./time";

const at = (iso: string) => Date.parse(`${iso}+09:00`);

describe("한국 시간 변환", () => {
  it("UTC 로는 전날이어도 한국 날짜로 묶는다", () => {
    expect(toDateKey(at("2026-12-29T00:00:00"))).toBe("2026-12-29");
    expect(toDateKey(at("2026-12-28T23:59:59"))).toBe("2026-12-28");
  });

  it("하루 범위는 한국 자정부터 다음 자정 직전까지다", () => {
    expect(dayRange("2026-12-29")).toEqual({
      start: at("2026-12-29T00:00:00"),
      end: at("2026-12-30T00:00:00")
    });
  });

  it("달과 해의 경계를 넘어 날짜를 옮긴다", () => {
    expect(shiftDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDateKey("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("존재하지 않는 날짜를 거른다", () => {
    expect(isDateKey("2026-12-29")).toBe(true);
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("2026-13-01")).toBe(false);
    expect(isDateKey("today")).toBe(false);
  });
});

describe("오전·오후", () => {
  it.each([
    ["2026-12-29T00:05:00", "오전 12:05"],
    ["2026-12-29T03:12:00", "오전 3:12"],
    ["2026-12-29T12:00:00", "오후 12:00"],
    ["2026-12-29T23:59:00", "오후 11:59"]
  ])("%s 를 %s 로 표시하고 다시 같은 시각으로 되돌린다", (iso, label) => {
    expect(formatClock(at(iso))).toBe(label);
    expect(fromClockParts(toClockParts(at(iso)))).toBe(at(iso));
  });
});

describe("표시 형식", () => {
  it.each([
    [0, "0분"],
    [-5, "0분"],
    [59, "59분"],
    [60, "1시간"],
    [130, "2시간 10분"]
  ])("%i분을 %s 로 표시한다", (minutes, label) => {
    expect(formatDuration(minutes * MINUTE_MS)).toBe(label);
  });

  it("날짜에 요일을 붙인다", () => {
    expect(formatDate("2026-12-29")).toBe("12월 29일 화요일");
  });

  it("지난해 날짜도 알 수 있게 연도를 붙인다", () => {
    expect(formatDateWithYear("2025-03-05")).toBe("2025년 3월 5일");
  });
});

describe("달력", () => {
  it("1일의 요일만큼 앞을 비우고 마지막 날까지 채운다", () => {
    const december = monthGrid("2026-12");
    expect(december.slice(0, 3)).toEqual([null, null, "2026-12-01"]);
    expect(december.at(-1)).toBe("2026-12-31");
  });

  it("윤년 2월은 29일까지다", () => {
    expect(monthGrid("2028-02").at(-1)).toBe("2028-02-29");
    expect(monthGrid("2027-02").at(-1)).toBe("2027-02-28");
  });

  it("해를 넘겨 달을 옮긴다", () => {
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(shiftMonthKey("2026-01", -1)).toBe("2025-12");
    expect(formatMonth("2027-01")).toBe("2027년 1월");
  });

  it("연도를 바꿔도 아직 오지 않은 달로는 가지 않는다", () => {
    expect(withYear("2026-11", 2025, "2026-12")).toBe("2025-11");
    expect(withYear("2026-11", 2027, "2027-03")).toBe("2027-03");
  });

  it("오늘과 어제는 말로, 나머지는 날짜로 표시한다", () => {
    expect(formatRelativeDate("2027-01-01", "2027-01-01")).toBe("오늘");
    expect(formatRelativeDate("2026-12-31", "2027-01-01")).toBe("어제");
    expect(formatRelativeDate("2026-12-30", "2027-01-01")).toBe("12월 30일");
  });
});
