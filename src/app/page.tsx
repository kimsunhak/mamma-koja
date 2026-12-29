import { connection } from "next/server";
import type { ReactNode } from "react";
import { Elapsed } from "@/components/elapsed";
import { NewRecordButton } from "@/components/new-record-button";
import { OngoingCard } from "@/components/ongoing-card";
import { RecordList } from "@/components/record-list";
import { Sky } from "@/components/sky";
import { recordTime, recordTitle } from "@/lib/records/describe";
import { type BabyRecord, isOngoing, RECORD_KINDS } from "@/lib/records/record";
import { getRecordRepository } from "@/lib/store";
import { formatDate, toDateKey } from "@/lib/time";

function sleepStatus(sleep: BabyRecord | null): {
  label: string;
  since: number | null;
} {
  if (sleep?.kind !== "sleep") return { label: "수면", since: null };
  return sleep.endedAt === null
    ? { label: "잠든 지", since: sleep.startedAt }
    : { label: "깬 지", since: sleep.endedAt };
}

function StatusTile({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 rounded-2xl bg-sky-tile px-4 py-3">
      <dt className="text-sm">{label}</dt>
      <dd className="font-display text-xl">{children}</dd>
    </div>
  );
}

export default async function HomePage() {
  await connection();
  const now = Date.now();
  const today = toDateKey(now);
  const repository = getRecordRepository();
  const { feeding, sleep, diaper } = repository.latest();
  const ongoing = repository.listOngoing().filter(isOngoing);
  const sleepState = sleepStatus(sleep);

  return (
    <>
      <Sky now={now}>
        <h1 className="text-sm">{formatDate(today)}</h1>
        <p className="mt-4">마지막 수유 시작 후</p>
        <p className="font-display text-5xl leading-tight">
          {feeding ? (
            <Elapsed since={feeding.startedAt} renderedAt={now} />
          ) : (
            "기록 전"
          )}
        </p>
        <p className="mt-1 text-sm">
          {feeding
            ? `${recordTitle(feeding)}, ${recordTime(feeding, today)}`
            : "아래에서 첫 수유를 기록해 보세요."}
        </p>
        <dl className="mt-4 flex gap-2">
          <StatusTile label={sleepState.label}>
            {sleepState.since === null ? (
              "기록 전"
            ) : (
              <Elapsed since={sleepState.since} renderedAt={now} />
            )}
          </StatusTile>
          <StatusTile label="기저귀 간 지">
            {diaper ? (
              <Elapsed since={diaper.startedAt} renderedAt={now} />
            ) : (
              "기록 전"
            )}
          </StatusTile>
        </dl>
      </Sky>

      <main className="space-y-6 px-4">
        {ongoing.length > 0 && (
          <ul aria-label="진행 중인 기록" className="space-y-2">
            {ongoing.map((record) => (
              <OngoingCard key={record.id} record={record} renderedAt={now} />
            ))}
          </ul>
        )}

        <section aria-labelledby="new-record">
          <h2 id="new-record" className="mb-3 font-display text-xl">
            기록하기
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {RECORD_KINDS.map((kind) => (
              <NewRecordButton key={kind} kind={kind} />
            ))}
          </div>
        </section>

        <section aria-labelledby="today">
          <h2 id="today" className="mb-3 font-display text-xl">
            오늘 기록
          </h2>
          <RecordList
            records={repository.listByDay(today)}
            dateKey={today}
            emptyMessage="오늘은 아직 기록이 없어요."
          />
        </section>
      </main>
    </>
  );
}
