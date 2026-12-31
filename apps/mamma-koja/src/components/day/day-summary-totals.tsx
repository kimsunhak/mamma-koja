import type { RecordKind } from "@/lib/api/record-types";
import type { DaySummary } from "@/lib/day-summary";
import { formatDuration } from "@/lib/time";

function Total({
  kind,
  label,
  value
}: {
  kind: RecordKind;
  label: string;
  value: string;
}) {
  return (
    <div data-kind={kind} className="rounded-3xl bg-kind-tint p-4 text-kind">
      <dt className="text-sm">{label}</dt>
      <dd className="mt-1 font-extrabold text-2xl">{value}</dd>
    </div>
  );
}

export function DaySummaryTotals({ summary }: { summary: DaySummary }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      <Total kind="breast" label="수유" value={`${summary.feedingCount}번`} />
      <Total
        kind="expressed"
        label="유축수유 총량"
        value={`${summary.expressedMl}ml`}
      />
      <Total
        kind="formula"
        label="분유수유 총량"
        value={`${summary.formulaMl}ml`}
      />
      <Total kind="pumping" label="유축 총량" value={`${summary.pumpedMl}ml`} />
      <Total
        kind="sleep"
        label="총 수면"
        value={formatDuration(summary.sleepMs)}
      />
      <Total
        kind="diaper"
        label="기저귀"
        value={`소변\u00a0${summary.peeCount} 대변\u00a0${summary.poopCount}`}
      />
    </dl>
  );
}
