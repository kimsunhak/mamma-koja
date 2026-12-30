"use client";

import { useState } from "react";
import { formatBabyAge } from "@/lib/baby-age";
import { formatDateWithYear } from "@/lib/time";
import { Calendar } from "../date-time/calendar";

export function BirthDateField({
  value,
  today,
  onChange
}: {
  value: string | null;
  today: string;
  onChange: (dateKey: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-3 rounded-2xl bg-page px-4 py-2 text-left aria-expanded:bg-accent-tint aria-expanded:text-accent"
        onClick={() => setOpen(!open)}
      >
        <span className="font-bold text-sm">생년월일</span>
        <span className="tabular-nums">
          {value ? formatDateWithYear(value) : "고르기"}
        </span>
      </button>
      {open && (
        <div className="mt-3">
          <Calendar
            value={value}
            today={today}
            onSelect={(dateKey) => {
              onChange(dateKey);
              setOpen(false);
            }}
          />
        </div>
      )}
      {value && (
        <p className="mt-2 px-1 text-muted text-sm">
          오늘은 {formatBabyAge(value, today)}이에요.
        </p>
      )}
    </div>
  );
}
