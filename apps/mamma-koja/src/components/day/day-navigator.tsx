"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate, shiftDateKey } from "@/lib/time";
import { Calendar } from "../date-time/calendar";
import { Chevron } from "@mamma-koja/ui/components/chevron";

const arrow =
  "grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-muted shadow-card";

export function DayNavigator({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between gap-1">
        <Link
          href={`/days/${shiftDateKey(date, -1)}`}
          aria-label="전날"
          className={arrow}
        >
          <Chevron direction="left" />
        </Link>
        <h1 className="font-extrabold text-lg">
          <button
            type="button"
            aria-expanded={open}
            className="group flex h-12 items-center gap-1 whitespace-nowrap rounded-2xl px-1"
            onClick={() => setOpen(!open)}
          >
            {formatDate(date)}
            <span className="text-muted group-aria-expanded:rotate-180">
              <Chevron direction="down" />
            </span>
          </button>
        </h1>
        {date < today ? (
          <Link
            href={`/days/${shiftDateKey(date, 1)}`}
            aria-label="다음 날"
            className={arrow}
          >
            <Chevron direction="right" />
          </Link>
        ) : (
          <span className="size-12 shrink-0" />
        )}
      </div>
      {open && (
        <div className="mt-3 rounded-3xl bg-surface p-3 shadow-card">
          <Calendar
            value={date}
            today={today}
            onSelect={(selected) => {
              setOpen(false);
              router.push(`/days/${selected}`);
            }}
          />
        </div>
      )}
    </div>
  );
}
