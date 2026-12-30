"use client";

import { useId } from "react";
import { cn } from "../lib/utils";

export function Choice<T extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  className
}: {
  legend: string;
  hideLegend?: boolean;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn(className)}>
      <legend
        className={hideLegend ? "sr-only" : "mb-2 font-bold text-muted text-sm"}
      >
        {legend}
      </legend>
      <div className="flex gap-1 rounded-2xl bg-page p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="grid h-11 flex-1 cursor-pointer place-items-center whitespace-nowrap rounded-xl px-3 text-muted has-checked:bg-accent-tint has-checked:font-bold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
