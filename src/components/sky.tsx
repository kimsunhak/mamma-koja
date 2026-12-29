import type { ReactNode } from "react";
import { toClockParts } from "@/lib/time";

type Phase = "night" | "dawn" | "day" | "dusk";

function phaseAt(epochMs: number): Phase {
  const { meridiem, hour } = toClockParts(epochMs);
  const hour24 = (hour % 12) + (meridiem === "pm" ? 12 : 0);
  if (hour24 < 5 || hour24 >= 20) return "night";
  if (hour24 < 8) return "dawn";
  if (hour24 < 17) return "day";
  return "dusk";
}

const STARS = [
  [232, 34, 1.2],
  [270, 62, 1],
  [292, 22, 1.5],
  [384, 88, 1.3],
  [368, 128, 1.2],
  [300, 150, 1],
] as const;

function NightSky() {
  return (
    <>
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" />
      ))}
      <path d="M352 62a34 34 0 1 1-38-46 27 27 0 0 0 38 46Z" fill="#ffe9a8" />
    </>
  );
}

function DaySky({ sun }: { sun: string }) {
  return (
    <>
      <circle cx="326" cy="60" r="44" fill={sun} opacity="0.3" />
      <circle cx="326" cy="60" r="28" fill={sun} />
      <path
        d="M318 108a14 14 0 0 1 14-14 20 20 0 0 1 38-3 15 15 0 0 1 20 17Z"
        fill="#fff"
        opacity="0.85"
      />
    </>
  );
}

const DECORATION: Record<Phase, ReactNode> = {
  night: <NightSky />,
  dawn: <DaySky sun="#ff9d7a" />,
  day: <DaySky sun="#ffc93d" />,
  dusk: <NightSky />,
};

export function Sky({ now, children }: { now: number; children: ReactNode }) {
  const phase = phaseAt(now);
  return (
    <header
      data-phase={phase}
      className="sky relative isolate overflow-hidden px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-16 text-sky-ink"
    >
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="xMaxYMin slice"
        className="absolute inset-0 -z-10 h-52 w-full"
        aria-hidden="true"
      >
        {DECORATION[phase]}
      </svg>
      <svg
        viewBox="0 0 400 60"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-px -z-10 h-14 w-full"
        aria-hidden="true"
      >
        <path
          d="M0 34c60-30 120-30 190-8s140 20 210-10v44H0Z"
          fill="var(--color-page)"
          opacity="0.45"
        />
        <path
          d="M0 48c80-22 150-14 220-4s120 6 180-12v28H0Z"
          fill="var(--color-page)"
        />
      </svg>
      {children}
    </header>
  );
}
