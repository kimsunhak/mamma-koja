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
  const { now, babySelection, records } = await getHomePageData();
  const { babies, selected } = babySelection;
  const today = toDateKey(now);

  return (
    <>
      <Sky now={now}>
        <h1 className="text-sm">{formatDate(today)}</h1>
        <BabySummary selection={babySelection} today={today} />
        {records && <HomeStatus latest={records.latest} now={now} />}
      </Sky>

      {records && selected && (
        <main className="space-y-8 px-5">
          {records.ongoing.length > 0 && (
            <ul aria-label="진행 중인 기록" className="space-y-2">
              {records.ongoing.map((record) => (
                <OngoingCard key={record.id} record={record} renderedAt={now} />
              ))}
            </ul>
          )}

          <Section title="기록하기">
            <div className="grid grid-cols-3 gap-2">
              {RECORD_KINDS.map((kind) => (
                <NewRecordButton
                  key={kind}
                  kind={kind}
                  baby={selected}
                  showsBabyName={babies.length > 1}
                />
              ))}
            </div>
          </Section>

          <Section title="오늘 기록">
            <RecordList
              records={records.today}
              dateKey={today}
              emptyMessage="오늘은 아직 기록이 없어요."
            />
          </Section>
        </main>
      )}
    </>
  );
}
