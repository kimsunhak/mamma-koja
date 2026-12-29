import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RecordList } from "@/components/record-list";
import type { RecordKind } from "@/lib/records/record";
import { summarizeDay } from "@/lib/records/summary";
import { getRecordRepository } from "@/lib/store";
import {
  formatDate,
  formatDuration,
  isDateKey,
  shiftDateKey,
  toDateKey,
} from "@/lib/time";

const arrow =
  "grid size-12 place-items-center rounded-2xl bg-surface text-2xl text-muted shadow-card";

function Total({
  kind,
  label,
  value,
}: {
  kind: RecordKind;
  label: string;
  value: string;
}) {
  return (
    <div data-kind={kind} className="rounded-3xl bg-kind-tint p-4 text-kind">
      <dt className="text-sm">{label}</dt>
      <dd className="mt-1 font-display text-2xl">{value}</dd>
    </div>
  );
}

export default async function DayPage({ params }: PageProps<"/days/[date]">) {
  await connection();
  const { date } = await params;
  if (!isDateKey(date)) notFound();

  const now = Date.now();
  const isPast = date < toDateKey(now);
  const records = getRecordRepository().listByDay(date);
  const summary = summarizeDay(records, date, now);

  return (
    <main className="space-y-6 px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/days/${shiftDateKey(date, -1)}`}
          aria-label="전날"
          className={arrow}
        >
          ‹
        </Link>
        <h1 className="text-center font-display text-2xl">
          {formatDate(date)}
        </h1>
        {isPast ? (
          <Link
            href={`/days/${shiftDateKey(date, 1)}`}
            aria-label="다음 날"
            className={arrow}
          >
            ›
          </Link>
        ) : (
          <span className="size-12" />
        )}
      </div>

      <dl className="grid grid-cols-2 gap-2">
        <Total kind="breast" label="수유" value={`${summary.feedingCount}번`} />
        <Total
          kind="bottle"
          label="분유·유축 총량"
          value={`${summary.bottleTotalMl}ml`}
        />
        <Total
          kind="sleep"
          label="총 수면"
          value={formatDuration(summary.sleepMs)}
        />
        <Total
          kind="diaper"
          label="기저귀"
          value={`소변 ${summary.peeCount} 대변 ${summary.poopCount}`}
        />
      </dl>

      <section aria-labelledby="records">
        <h2 id="records" className="mb-3 font-display text-xl">
          기록
        </h2>
        <RecordList
          records={records}
          dateKey={date}
          emptyMessage="이날은 기록이 없어요."
        />
      </section>
    </main>
  );
}
