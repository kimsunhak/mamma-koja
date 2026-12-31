/** 한국은 서머타임이 없어 고정 오프셋으로 계산해도 안전하다. */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * MINUTE_MS;

export type Meridiem = "am" | "pm";

export type ClockParts = {
  /** YYYY-MM-DD */
  date: string;
  meridiem: Meridiem;
  /** 1~12 */
  hour: number;
  minute: number;
};

export function meridiemLabel(meridiem: Meridiem): string {
  return meridiem === "am" ? "오전" : "오후";
}

function toKst(epochMs: number): Date {
  return new Date(epochMs + KST_OFFSET_MS);
}

export function toDateKey(epochMs: number): string {
  return toKst(epochMs).toISOString().slice(0, 10);
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function dayRange(dateKey: string): { start: number; end: number } {
  const start = Date.parse(`${dateKey}T00:00:00Z`) - KST_OFFSET_MS;
  return { start, end: start + DAY_MS };
}

export function shiftDateKey(dateKey: string, days: number): string {
  return toDateKey(dayRange(dateKey).start + days * DAY_MS);
}

export function toClockParts(epochMs: number): ClockParts {
  const kst = toKst(epochMs);
  const hour24 = kst.getUTCHours();
  return {
    date: toDateKey(epochMs),
    meridiem: hour24 < 12 ? "am" : "pm",
    hour: hour24 % 12 === 0 ? 12 : hour24 % 12,
    minute: kst.getUTCMinutes()
  };
}

export function fromClockParts(parts: ClockParts): number {
  const hour24 = (parts.hour % 12) + (parts.meridiem === "pm" ? 12 : 0);
  return dayRange(parts.date).start + (hour24 * 60 + parts.minute) * MINUTE_MS;
}

export function formatClock(epochMs: number): string {
  const { meridiem, hour, minute } = toClockParts(epochMs);
  return `${meridiemLabel(meridiem)} ${hour}:${String(minute).padStart(2, "0")}`;
}

export function formatDuration(durationMs: number): string {
  const totalMinutes = Math.max(0, Math.floor(durationMs / MINUTE_MS));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}분`;
  if (minutes === 0) return `${hours}시간`;
  return `${hours}시간 ${minutes}분`;
}

export function formatDate(dateKey: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

export function formatDateWithYear(dateKey: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "UTC",
    dateStyle: "long"
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

/** YYYY-MM-DD 에서 YYYY-MM 만 꺼낸다. */
export function toMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

function parseMonthKey(monthKey: string): { year: number; month: number } {
  return {
    year: Number(monthKey.slice(0, 4)),
    month: Number(monthKey.slice(5, 7))
  };
}

export function shiftMonthKey(monthKey: string, months: number): string {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(Date.UTC(year, month - 1 + months, 1))
    .toISOString()
    .slice(0, 7);
}

export function formatMonth(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return `${year}년 ${month}월`;
}

/** 같은 달의 다른 연도. 아직 오지 않은 달이 되면 이번 달로 맞춘다. */
export function withYear(
  monthKey: string,
  year: number,
  currentMonthKey: string
): string {
  const moved = `${year}${monthKey.slice(4)}`;
  return moved > currentMonthKey ? currentMonthKey : moved;
}

/** 일요일부터 시작하는 달력 칸. 1일 앞의 빈칸은 null 이다. */
export function monthGrid(monthKey: string): (string | null)[] {
  const { year, month } = parseMonthKey(monthKey);
  const leadingBlanks = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [
    ...Array<null>(leadingBlanks).fill(null),
    ...Array.from(
      { length: dayCount },
      (_, index) => `${monthKey}-${String(index + 1).padStart(2, "0")}`
    )
  ];
}

export function formatRelativeDate(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return "오늘";
  if (dateKey === shiftDateKey(todayKey, -1)) return "어제";
  return formatDate(dateKey).split(" ").slice(0, 2).join(" ");
}

/** 한국 시간 `YYYY-MM-DD`, `HH:MM:SS`. 없는 날짜나 시각이면 null */
export function fromClockTime(dateKey: string, time: string): number | null {
  const isClock = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time);
  return isDateKey(dateKey) && isClock
    ? Date.parse(`${dateKey}T${time}Z`) - KST_OFFSET_MS
    : null;
}
