import { connection } from "next/server";
import { BabySummary } from "@/components/home/baby-summary";
import { HomeStatus } from "@/components/home/home-status";
import { Sky } from "@/components/home/sky";
import { NewRecordButton } from "@/components/record/new-record-button";
import { OngoingCard } from "@/components/record/ongoing-card";
import { RecordList } from "@/components/record/record-list";
import { Section } from "@/components/section";
import { getHomePageData } from "@/lib/api/home-page-data";
import { RECORD_KINDS } from "@/lib/api/record-types";
import { formatDate, toDateKey } from "@/lib/time";

export default async function HomePage() {
  await connection();
  const { now, babySelection, latest, ongoing, todayRecords } =
    await getHomePageData();
  const today = toDateKey(now);

  return (
    <>
      <Sky now={now}>
        <h1 className="text-sm">{formatDate(today)}</h1>
        <BabySummary selection={babySelection} today={today} />
        <HomeStatus latest={latest} now={now} />
      </Sky>

      <main className="space-y-8 px-5">
        {ongoing.length > 0 && (
          <ul aria-label="진행 중인 기록" className="space-y-2">
            {ongoing.map((record) => (
              <OngoingCard key={record.id} record={record} renderedAt={now} />
            ))}
          </ul>
        )}

        <Section title="기록하기">
          <div className="grid grid-cols-4 gap-2">
            {RECORD_KINDS.map((kind) => (
              <NewRecordButton
                key={kind}
                kind={kind}
                selection={babySelection}
              />
            ))}
          </div>
        </Section>

        <Section title="오늘 기록">
          <RecordList
            records={todayRecords}
            dateKey={today}
            emptyMessage="오늘은 아직 기록이 없어요."
          />
        </Section>
      </main>
    </>
  );
}
