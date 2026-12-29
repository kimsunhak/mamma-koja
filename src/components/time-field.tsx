"use client";

import { type ClockParts, toClockParts } from "@/lib/time";
import { Choice } from "./choice";

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute);
const MERIDIEMS = [
  { value: "am", label: "오전" },
  { value: "pm", label: "오후" },
] as const;

const control =
  "h-12 rounded-2xl bg-page px-3 text-center text-ink tabular-nums";

export function TimeField({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: ClockParts;
  onChange: (value: ClockParts) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-bold text-muted text-sm">{legend}</legend>
      <div className="flex gap-2">
        <input
          type="date"
          aria-label={`${legend} 날짜`}
          required
          className={`${control} min-w-0 flex-1`}
          value={value.date}
          onChange={(event) => {
            // 날짜를 지우는 중간 상태를 받으면 계산할 수 없는 시각이 된다.
            if (event.target.value) {
              onChange({ ...value, date: event.target.value });
            }
          }}
        />
        <button
          type="button"
          className="h-12 rounded-2xl bg-accent-tint px-5 font-bold text-accent"
          onClick={() => onChange(toClockParts(Date.now()))}
        >
          지금
        </button>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Choice
            legend={`${legend} 오전·오후`}
            hideLegend
            options={MERIDIEMS}
            value={value.meridiem}
            onChange={(meridiem) => onChange({ ...value, meridiem })}
          />
        </div>
        <select
          aria-label={`${legend} 시`}
          className={`${control} w-18`}
          value={value.hour}
          onChange={(event) =>
            onChange({ ...value, hour: Number(event.target.value) })
          }
        >
          {HOURS.map((hour) => (
            <option key={hour} value={hour}>
              {hour}시
            </option>
          ))}
        </select>
        <select
          aria-label={`${legend} 분`}
          className={`${control} w-18`}
          value={value.minute}
          onChange={(event) =>
            onChange({ ...value, minute: Number(event.target.value) })
          }
        >
          {MINUTES.map((minute) => (
            <option key={minute} value={minute}>
              {String(minute).padStart(2, "0")}분
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}
