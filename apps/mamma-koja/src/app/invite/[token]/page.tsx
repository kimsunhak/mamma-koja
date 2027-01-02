import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AcceptInvite } from "@/components/family/accept-invite";
import { EntryCard } from "@/components/login/entry-card";
import { KakaoLoginLink } from "@/components/login/kakao-login-link";
import { getInvitePageData } from "@/lib/api/invite-page-data";

/** 주소에 든 초대 값이 다른 사이트로 넘어가지 않게 한다. */
export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false }
};

export default async function InvitePage({
  params
}: PageProps<"/invite/[token]">) {
  await connection();
  const { token } = await params;
  const { invite, viewer, hasJoined } = await getInvitePageData(token);
  if (hasJoined) redirect("/");

  if (!invite) {
    return (
      <EntryCard
        title="쓸 수 없는 초대 링크예요"
        description="기간이 지났거나 이미 쓴 링크예요. 초대한 사람에게 새 링크를 받아 주세요."
      />
    );
  }

  const title =
    invite.kind === "member" ? `${invite.familyName} 초대` : "새 가족 만들기";
  return viewer ? (
    <EntryCard
      title={title}
      description={`${viewer.nickname} 님으로 로그인했어요.`}
    >
      <AcceptInvite token={token} kind={invite.kind} />
    </EntryCard>
  ) : (
    <EntryCard title={title} description="로그인하면 바로 시작할 수 있어요.">
      <KakaoLoginLink invite={token} />
    </EntryCard>
  );
}
