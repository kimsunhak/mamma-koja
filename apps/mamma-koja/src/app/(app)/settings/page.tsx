import { connection } from "next/server";
import { createFamilyInvite } from "@/components/family/family-actions";
import { FamilyMembers } from "@/components/family/family-members";
import { InviteLink } from "@/components/family/invite-link";
import { LogOutButton } from "@/components/family/log-out-button";
import { Section } from "@/components/section";
import { BabySettings } from "@/components/settings/baby-settings";
import { WatchSettings } from "@/components/watch/watch-settings";
import { getSettingsPageData } from "@/lib/api/settings-page-data";

export default async function SettingsPage() {
  await connection();
  const { today, viewer, families, watches } = await getSettingsPageData();
  const isInOneFamily = families.length === 1;

  return (
    <main className="space-y-8 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <h1 className="font-extrabold text-2xl">설정</h1>
      {families.map((family) => {
        const prefix = isInOneFamily ? "" : `${family.name} `;
        return (
          <div key={family.id} className="space-y-8">
            <Section title={`${prefix}아기 정보`}>
              <BabySettings
                familyId={family.id}
                babies={family.babies}
                canRemove={family.role === "admin"}
                today={today}
              />
            </Section>
            <Section title={isInOneFamily ? family.name : `${prefix}가족`}>
              <FamilyMembers
                family={family}
                members={family.members}
                viewerId={viewer.id}
              />
            </Section>
          </div>
        );
      })}
      {viewer.isAppAdmin && (
        <Section title="다른 가족 초대">
          <InviteLink
            label="새 가족 링크 만들기"
            description="받은 사람이 자기 가족을 따로 만들어요. 7일 안에 한 번만 쓸 수 있어요."
            create={createFamilyInvite}
          />
        </Section>
      )}
      <Section title="애플워치 연결">
        <WatchSettings watches={watches} />
      </Section>
      <Section title="내 계정">
        <div className="mb-3">
          <p className="wrap-anywhere font-bold">{viewer.nickname}</p>
          <p className="mt-1 wrap-anywhere text-muted text-sm">
            {viewer.email}
          </p>
        </div>
        <LogOutButton />
      </Section>
    </main>
  );
}
