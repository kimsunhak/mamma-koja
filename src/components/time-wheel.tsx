"use client";

import { type KeyboardEvent, useId, useLayoutEffect, useRef } from "react";
import { type ClockParts, type Meridiem, meridiemLabel } from "@/lib/time";

const ROW_PX = 40;
const VISIBLE_ROWS = 5;
const EDGE_PX = (ROW_PX * (VISIBLE_ROWS - 1)) / 2;

const MERIDIEMS: Meridiem[] = ["am", "pm"];
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute);

function WheelColumn<T extends string | number>({
  label,
  items,
  value,
  format,
  onChange,
}: {
  label: string;
  items: readonly T[];
  value: T;
  format: (item: T) => string;
  onChange: (item: T) => void;
}) {
  const id = useId();
  const column = useRef<HTMLDivElement>(null);
  const index = items.indexOf(value);
  // 손으로 돌리는 중에 화면이 다시 그려지면서 휠을 뒤로 당기지 않도록,
  // 휠이 스스로 알린 위치와 바깥에서 바뀐 위치를 구분한다.
  const wheelIndex = useRef(-1);

  useLayoutEffect(() => {
    if (index === wheelIndex.current) return;
    wheelIndex.current = index;
    column.current?.scrollTo({ top: index * ROW_PX });
  }, [index]);

  function followScroll() {
    const top = column.current?.scrollTop ?? 0;
    const next = Math.min(
      items.length - 1,
      Math.max(0, Math.round(top / ROW_PX)),
    );
    if (next === wheelIndex.current) return;
    wheelIndex.current = next;
    onChange(items[next]);
  }

  function moveByKey(event: KeyboardEvent) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = items[index + step];
    if (next !== undefined) onChange(next);
  }

  return (
    <div
      ref={column}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${id}-${index}`}
      tabIndex={0}
      onScroll={followScroll}
      onKeyDown={moveByKey}
      className="wheel relative flex-1 snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-2xl"
      style={{ height: ROW_PX * VISIBLE_ROWS, paddingBlock: EDGE_PX }}
    >
      {items.map((item, itemIndex) => (
        // biome-ignore lint/a11y/useFocusableInteractive: 초점은 목록이 갖고 aria-activedescendant 로 항목을 가리킨다.
        // biome-ignore lint/a11y/useKeyWithClickEvents: 키보드 조작은 목록의 방향키가 맡는다.
        <div
          key={item}
          id={`${id}-${itemIndex}`}
          role="option"
          aria-selected={item === value}
          onClick={() => onChange(item)}
          className="grid cursor-pointer snap-center place-items-center text-lg text-muted tabular-nums aria-selected:font-display aria-selected:text-2xl aria-selected:text-accent"
          style={{ height: ROW_PX }}
        >
          {format(item)}
        </div>
      ))}
    </div>
  );
}

export function TimeWheel({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: ClockParts;
  /** 여러 휠이 동시에 돌아도 서로 덮어쓰지 않도록 바뀐 부분만 알린다. */
  onChange: (change: Partial<ClockParts>) => void;
}) {
  return (
    <div className="relative isolate flex gap-1">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 rounded-2xl bg-accent-tint"
        style={{ height: ROW_PX }}
      />
      <WheelColumn
        label={`${legend} 오전·오후`}
        items={MERIDIEMS}
        value={value.meridiem}
        format={meridiemLabel}
        onChange={(meridiem) => onChange({ meridiem })}
      />
      <WheelColumn
        label={`${legend} 시`}
        items={HOURS}
        value={value.hour}
        format={(hour) => `${hour}시`}
        onChange={(hour) => onChange({ hour })}
      />
      <WheelColumn
        label={`${legend} 분`}
        items={MINUTES}
        value={value.minute}
        format={(minute) => `${String(minute).padStart(2, "0")}분`}
        onChange={(minute) => onChange({ minute })}
      />
    </div>
  );
}
