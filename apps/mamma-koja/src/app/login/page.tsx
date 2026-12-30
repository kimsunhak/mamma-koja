import { ErrorMessage } from "@/components/error-message";
import { EntryCard } from "@/components/login/entry-card";
import { KakaoLoginLink } from "@/components/login/kakao-login-link";

const PROBLEMS: Record<string, string> = {
  invite: "초대받은 가족만 쓸 수 있어요. 받은 초대 링크를 다시 열어 주세요.",
  email:
    "이메일이 있어야 로그인할 수 있어요. 카카오계정에 이메일을 등록하고 제공에 동의한 뒤, 받은 초대 링크를 다시 열어 주세요.",
  retry: "로그인을 마치지 못했어요. 다시 눌러 주세요."
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { problem } = await searchParams;
  const message = typeof problem === "string" ? PROBLEMS[problem] : undefined;

  return (
    <EntryCard
      title="맘마코자"
      description="가족이 함께 쓰는 수유·수면·기저귀 기록"
    >
      <div className="space-y-4">
        <ErrorMessage>{message ?? null}</ErrorMessage>
        <KakaoLoginLink />
      </div>
    </EntryCard>
  );
}
