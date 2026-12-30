import Link from "next/link";
import type { BabyProfile } from "@/lib/api/baby-profile-types";
import { formatBabyAge } from "@/lib/baby-age";

export function BabySummary({
  profile,
  today
}: {
  profile: BabyProfile | null;
  today: string;
}) {
  if (!profile) {
    return (
      <Link
        href="/settings"
        className="mt-2 inline-flex h-11 items-center rounded-full bg-sky-tile px-4 font-bold text-sm"
      >
        아기 정보 넣기
      </Link>
    );
  }
  return (
    // 오른쪽의 해와 달에 글자가 겹치지 않게 자리를 비운다.
    <p className="mt-1 mr-24 wrap-anywhere">
      <span className="font-display text-lg">{profile.name}</span> ·{" "}
      <span className="inline-block text-sm">
        {formatBabyAge(profile.birthDate, today)}
      </span>
    </p>
  );
}
