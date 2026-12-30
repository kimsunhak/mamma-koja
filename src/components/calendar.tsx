"use client";

import { useState } from "react";
import {
  formatDate,
  formatMonth,
  monthGrid,
  shiftMonthKey,
  toMonthKey,
} from "@/lib/time";
import { Chevron } from "./chevron";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const monthButton =
  "grid size-11 place-items-center rounded-full text-muted disabled:opacity-30";

export function Calendar({
  value,
  today,
  onSelect,
}: {
  value: string;
  today: string;
  onSelect: (dateKey: string) => void;
}) {
  const [month, setMonth] = useState(toMonthKey(value));

  function dayTone(dateKey: string): string {
    if (dateKey === value) return "bg-accent font-bold text-on-accent";
    if (dateKey === today) {
      return "font-bold text-accent ring-2 ring-accent/40 ring-inset";
    }
    return "enabled:hover:bg-accent-tint disabled:opacity-30";
  }

  return (
    <div>
      <div className="mb-1 flex items-center">
        <button
          type="button"
          aria-label="이전 달"
          className={monthButton}
          onClick={() => setMonth(shiftMonthKey(month, -1))}
        >
          <Chevron direction="left" />
        </button>
        <p aria-live="polite" className="font-display text-lg">
          {formatMonth(month)}
        </p>
        <button
          type="button"
          aria-label="다음 달"
          disabled={month >= toMonthKey(today)}
          className={monthButton}
          onClick={() => setMonth(shiftMonthKey(month, 1))}
        >
          <Chevron direction="right" />
        </button>
        <button
          type="button"
          className="ml-auto h-10 rounded-full bg-accent-tint px-4 font-bold text-accent text-sm"
          onClick={() => {
            setMonth(toMonthKey(today));
            onSelect(today);
          }}
        >
          오늘
        </button>
      </div>
      <div className="grid grid-cols-7 place-items-center gap-y-0.5">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            aria-hidden="true"
            className="grid h-8 place-items-center text-muted text-xs first:text-danger"
          >
            {weekday}
          </span>
        ))}
        {monthGrid(month).map((dateKey, index) =>
          dateKey === null ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: 빈칸은 자리로만 구분되고 순서가 바뀌지 않는다.
            <span key={`blank-${index}`} />
          ) : (
            <button
              key={dateKey}
              type="button"
              aria-label={formatDate(dateKey)}
              aria-pressed={dateKey === value}
              aria-current={dateKey === today ? "date" : undefined}
              disabled={dateKey > today}
              onClick={() => onSelect(dateKey)}
              className={`size-10 rounded-full tabular-nums ${dayTone(dateKey)}`}
            >
              {Number(dateKey.slice(8))}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
