import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BabySelect } from "@/components/baby/baby-select";
import { DayNavigator } from "@/components/day/day-navigator";
import { DaySummaryTotals } from "@/components/day/day-summary-totals";
import { RecordList } from "@/components/record/record-list";
import { Section } from "@/components/section";
import { getDayPageData } from "@/lib/api/day-page-data";
import { isDateKey } from "@/lib/time";

export default async function DayPage({ params }: PageProps<"/days/[date]">) {
  await connection();
  const { date } = await params;
  if (!isDateKey(date)) notFound();

  const { today, babySelection, records, summary } = await getDayPageData(date);
  const { babies, selected } = babySelection;

  return (
    <main className="space-y-8 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <div className="space-y-4">
        {selected && babies.length > 1 && (
          <BabySelect
            selection={babySelection}
            selectedId={selected.id}
            className="bg-surface shadow-card"
          />
        )}
        <DayNavigator date={date} today={today} />
      </div>
      <DaySummaryTotals summary={summary} />

      <Section title="기록">
        <RecordList
          records={records}
          dateKey={date}
          emptyMessage="이날은 기록이 없어요."
        />
      </Section>
    </main>
  );
}
