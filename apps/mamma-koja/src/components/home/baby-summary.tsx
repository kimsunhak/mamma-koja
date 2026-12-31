import Link from "next/link";
import type { BabySelection } from "@/lib/api/baby-types";
import { formatBabyAge } from "@/lib/baby-age";
import { BabyPhoto } from "../baby/baby-photo";
import { BabySelect } from "../baby/baby-select";

export function BabySummary({
  selection,
  today
}: {
  selection: BabySelection;
  today: string;
}) {
  const { babies, families, selected } = selection;
  if (families.length === 0) {
    return (
      <p className="mt-3 mr-24">
        들어간 가족이 없어요. 가족에게 초대 링크를 받아 주세요.
      </p>
    );
  }
  if (!selected) {
    return (
      <Link
        href="/settings"
        className="mt-3 inline-flex h-11 items-center rounded-full bg-sky-tile px-4 font-bold text-sm"
      >
        아기 정보 넣기
      </Link>
    );
  }

  const age = formatBabyAge(selected.birthDate, today);
  const photo = selected.photoId && (
    <BabyPhoto
      photoId={selected.photoId}
      name={selected.name}
      className="size-14"
    />
  );
  if (babies.length > 1) {
    return (
      <div className="mt-3 mr-24 flex items-center gap-3">
        {photo}
        <div className="min-w-0">
          <BabySelect
            selection={selection}
            selectedId={selected.id}
            className="bg-sky-tile"
          />
          <p className="mt-2 text-sm">{age}</p>
        </div>
      </div>
    );
  }
  return (
    // 오른쪽의 해와 달에 글자가 겹치지 않게 자리를 비운다.
    <div className="mt-2 mr-24 flex items-center gap-3">
      {photo}
      <p className="min-w-0 wrap-anywhere">
        <span className="font-extrabold text-lg">{selected.name}</span> ·{" "}
        <span className="inline-block text-sm">{age}</span>
      </p>
    </div>
  );
}
