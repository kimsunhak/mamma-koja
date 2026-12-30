import { DAY_MS, dayRange } from "./time";

/** 백일을 세는 방식대로 태어난 날을 1일로 센다. */
function ageInDays(birthDate: string, today: string): number {
  return (dayRange(today).start - dayRange(birthDate).start) / DAY_MS + 1;
}

/** 다 채운 달만 센다. */
function ageInMonths(birthDate: string, today: string): number {
  const monthCount = (dateKey: string) =>
    Number(dateKey.slice(0, 4)) * 12 + Number(dateKey.slice(5, 7));
  const dayOfMonth = (dateKey: string) => Number(dateKey.slice(8));
  const months = monthCount(today) - monthCount(birthDate);
  return dayOfMonth(today) < dayOfMonth(birthDate) ? months - 1 : months;
}

export function formatBabyAge(birthDate: string, today: string): string {
  return `태어난 지 ${ageInDays(birthDate, today)}일 (${ageInMonths(birthDate, today)}개월)`;
}
