import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BabySelect } from "@/components/baby/baby-select";
import { DayNavigator } from "@/components/day/day-navigator";
import { DaySummaryTotals } from "@/components/day/day-summary-totals";
import { RecordList } from "@/components/record/record-list";
import { getDayPageData } from "@/lib/api/day-page-data";
import { isDateKey } from "@/lib/time";

export default async function DayPage({ params }: PageProps<"/days/[date]">) {
  await connection();
  const { date } = await params;
  if (!isDateKey(date)) notFound();

  const { today, babySelection, records, summary } = await getDayPageData(date);
  const { babies, selected } = babySelection;

  return (
    <main className="space-y-6 px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      {selected && babies.length > 1 && (
        <BabySelect
          babies={babies}
          selectedId={selected.id}
          className="bg-surface shadow-card"
        />
      )}
      <DayNavigator date={date} today={today} />
      <DaySummaryTotals summary={summary} />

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
