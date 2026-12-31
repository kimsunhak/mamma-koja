import type { ReactNode } from "react";
import type { RecordKind } from "@/lib/api/record-types";

const BOTTLE_SHAPE = (
  <>
    <path d="M10 5.5c0-1.4.6-2.7 2-2.7s2 1.3 2 2.7" />
    <path d="M8 5.8h8v2.6H8z" />
    <path d="M8.4 8.4C7.3 9.4 6.8 10.6 6.8 12v6.4a2.8 2.8 0 0 0 2.8 2.8h4.8a2.8 2.8 0 0 0 2.8-2.8V12c0-1.4-.5-2.6-1.6-3.6" />
  </>
);

const SHAPES: Record<RecordKind, ReactNode> = {
  breast: (
    <>
      <path d="M12 2.8c3.7 4.3 6.4 7.5 6.4 11a6.4 6.4 0 0 1-12.8 0c0-3.5 2.7-6.7 6.4-11Z" />
      <path
        d="M12 17.2c-1.9-1.2-3-2.2-3-3.5a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 1.3-1.1 2.3-3 3.5Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  expressed: (
    <>
      {BOTTLE_SHAPE}
      <path
        d="M12 18.2c-1.9-1.2-3-2.2-3-3.5a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 1.3-1.1 2.3-3 3.5Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  formula: (
    <>
      {BOTTLE_SHAPE}
      <path d="M13.6 12.4h3.4M13.6 15.4h3.4" />
    </>
  ),
  pumping: (
    <>
      <path d="M3 2.8c3.4 0 4.4 2.2 7.4 2.2H14v4.2h-3.6c-3 0-4 2.2-7.4 2.2Z" />
      <path d="M14 6.2 19.6 4M12 9.2v2.4" />
      <path d="M8.4 11.6h7.2v7a2.6 2.6 0 0 1-2.6 2.6h-2a2.6 2.6 0 0 1-2.6-2.6Z" />
      <path d="M8.4 16.2h7.2" />
    </>
  ),
  sleep: (
    <>
      <path d="M19.6 14.6A8 8 0 1 1 10 4.2a6.6 6.6 0 0 0 9.6 10.4Z" />
      <path d="M15.2 4h4.4l-4.4 5h4.4" />
    </>
  ),
  diaper: (
    <>
      <path d="M3 6.2h18v3.4c-3.9.3-6.3 2.9-6.6 8.2H9.6C9.3 12.5 6.9 9.9 3 9.6Z" />
      <path d="M3 9.6h3.2M17.8 9.6H21" />
    </>
  )
};

export function KindIcon({
  kind,
  className = "size-6"
}: {
  kind: RecordKind;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {SHAPES[kind]}
    </svg>
  );
}

export function KindBadge({ kind }: { kind: RecordKind }) {
  return (
    <span
      data-kind={kind}
      className="grid size-11 shrink-0 place-items-center rounded-2xl bg-kind-tint text-kind"
    >
      <KindIcon kind={kind} />
    </span>
  );
}
