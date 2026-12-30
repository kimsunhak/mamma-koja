import { connection } from "next/server";
import { Section } from "@/components/section";
import { BabySettings } from "@/components/settings/baby-settings";
import { getSettingsPageData } from "@/lib/api/settings-page-data";

export default async function SettingsPage() {
  await connection();
  const { today, babies } = getSettingsPageData();

  return (
    <main className="space-y-8 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <h1 className="font-extrabold text-2xl">설정</h1>
      <Section title="아기 정보">
        <BabySettings babies={babies} today={today} />
      </Section>
    </main>
  );
}
