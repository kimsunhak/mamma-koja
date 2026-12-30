import { connection } from "next/server";
import { BabyProfileForm } from "@/components/settings/baby-profile-form";
import { getSettingsPageData } from "@/lib/api/settings-page-data";

export default async function SettingsPage() {
  await connection();
  const { today, babyProfile } = getSettingsPageData();

  return (
    <main className="space-y-6 px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <h1 className="font-display text-2xl">설정</h1>
      <section aria-labelledby="baby">
        <h2 id="baby" className="mb-3 font-display text-xl">
          아기 정보
        </h2>
        <BabyProfileForm profile={babyProfile} today={today} />
      </section>
    </main>
  );
}
