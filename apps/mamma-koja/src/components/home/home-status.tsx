import type { ReactNode } from "react";
import type { BabyRecord, LatestRecords } from "@/lib/api/record-types";
import { recordTime, recordTitle } from "@/lib/record-text";
import { toDateKey } from "@/lib/time";
import { Elapsed } from "../record/elapsed";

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
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 rounded-2xl bg-sky-tile p-4">
      <dt className="text-sm">{label}</dt>
      <dd className="mt-1 font-extrabold text-xl">{children}</dd>
    </div>
  );
}

export function HomeStatus({
  latest,
  now
}: {
  latest: LatestRecords;
  now: number;
}) {
  const { feeding, sleep, diaper } = latest;
  const sleepState = sleepStatus(sleep);

  return (
    <>
      <p className="mt-6 text-sm">마지막 수유 시작 후</p>
      <p className="mt-1 font-extrabold text-5xl leading-tight">
        {feeding ? (
          <Elapsed since={feeding.startedAt} renderedAt={now} />
        ) : (
          "기록 전"
        )}
      </p>
      <p className="mt-2 text-sm">
        {feeding
          ? `${recordTitle(feeding)}, ${recordTime(feeding, toDateKey(now))}`
          : "아래에서 첫 수유를 기록해 보세요."}
      </p>
      <dl className="mt-6 flex gap-2">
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
    </>
  );
}
