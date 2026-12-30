import { withYear } from "@/lib/time";

const YEAR_COUNT = 6;
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const choice =
  "h-10 rounded-xl tabular-nums enabled:hover:bg-accent-tint disabled:opacity-30 aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-on-accent aria-pressed:hover:bg-accent";

/** 최근 몇 해를 보여주고, 더 오래된 해를 보고 있으면 그 해부터 보여준다. */
function yearsUpTo(currentYear: number, viewedYear: number): number[] {
  const first = Math.min(currentYear - YEAR_COUNT + 1, viewedYear);
  return Array.from(
    { length: currentYear - first + 1 },
    (_, index) => first + index,
  );
}

export function MonthPicker({
  month,
  currentMonth,
  onYearSelect,
  onMonthSelect,
}: {
  month: string;
  currentMonth: string;
  onYearSelect: (monthKey: string) => void;
  onMonthSelect: (monthKey: string) => void;
}) {
  const year = Number(month.slice(0, 4));
  const years = yearsUpTo(Number(currentMonth.slice(0, 4)), year);

  return (
    <div className="pt-1">
      <fieldset className="grid grid-cols-3 gap-1">
        <legend className="sr-only">연도</legend>
        {years.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === year}
            className={choice}
            onClick={() => onYearSelect(withYear(month, option, currentMonth))}
          >
            {option}년
          </button>
        ))}
      </fieldset>
      <fieldset className="mt-2 grid grid-cols-4 gap-1 border-line border-t pt-2">
        <legend className="sr-only">월</legend>
        {MONTHS.map((option) => {
          const monthKey = `${year}-${String(option).padStart(2, "0")}`;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={monthKey === month}
              disabled={monthKey > currentMonth}
              className={choice}
              onClick={() => onMonthSelect(monthKey)}
            >
              {option}월
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
