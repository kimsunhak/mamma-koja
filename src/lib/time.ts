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
    minute: kst.getUTCMinutes(),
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
    weekday: "long",
  }).format(new Date(`${dateKey}T00:00:00Z`));
}
