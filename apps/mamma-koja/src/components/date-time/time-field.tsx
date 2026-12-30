"use client";

import { useState } from "react";
import {
  type ClockParts,
  formatClock,
  formatRelativeDate,
  fromClockParts,
  toClockParts,
  toDateKey
} from "@/lib/time";
import { Calendar } from "./calendar";
import { TimeWheel } from "./time-wheel";

type Panel = "date" | "time";

const opener =
  "h-12 flex-1 whitespace-nowrap rounded-2xl bg-page px-2 font-bold tabular-nums aria-expanded:bg-accent-tint aria-expanded:text-accent";

/** 펼친 내용이 아래에 붙어 있는 저장 버튼에 가려지지 않게 끌어올린다. */
function revealPanel(panel: HTMLDivElement | null) {
  panel?.scrollIntoView({ block: "nearest" });
}

export function TimeField({
  legend,
  value,
  onChange
}: {
  legend: string;
  value: ClockParts;
  onChange: (change: Partial<ClockParts>) => void;
}) {
  const [open, setOpen] = useState<Panel | null>(null);
  // 입력창을 열어 둔 채 자정을 넘겨도 "오늘"이 맞도록 그릴 때마다 시각을 다시 읽는다.
  // eslint-disable-next-line react-hooks/purity
  const today = toDateKey(Date.now());

  const toggle = (panel: Panel) => setOpen(open === panel ? null : panel);

  return (
    <fieldset>
      <legend className="mb-2 font-bold text-muted text-sm">{legend}</legend>
      <div className="flex gap-2">
        <button
          type="button"
          aria-expanded={open === "date"}
          className={opener}
          onClick={() => toggle("date")}
        >
          <span className="sr-only">날짜 </span>
          {formatRelativeDate(value.date, today)}
        </button>
        <button
          type="button"
          aria-expanded={open === "time"}
          className={opener}
          onClick={() => toggle("time")}
        >
          <span className="sr-only">시각 </span>
          {formatClock(fromClockParts(value))}
        </button>
        <button
          type="button"
          className="h-12 rounded-2xl bg-accent-tint px-4 font-bold text-accent"
          onClick={() => onChange(toClockParts(Date.now()))}
        >
          지금
        </button>
      </div>
      {open && (
        <div
          key={open}
          ref={revealPanel}
          className="mt-2 scroll-mb-28 rounded-3xl border border-line p-3"
        >
          {open === "date" ? (
            <Calendar
              value={value.date}
              today={today}
              onSelect={(date) => {
                onChange({ date });
                setOpen(null);
              }}
            />
          ) : (
            <TimeWheel legend={legend} value={value} onChange={onChange} />
          )}
        </div>
      )}
    </fieldset>
  );
}
