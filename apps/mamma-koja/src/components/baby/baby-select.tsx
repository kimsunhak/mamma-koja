"use client";

import { Chevron } from "@mamma-koja/ui/components/chevron";
import { cn } from "@mamma-koja/ui/lib/utils";
import { useState } from "react";
import type { Baby, BabySelection } from "@/lib/api/baby-types";
import { useServerAction } from "../use-server-action";
import { selectBaby } from "./baby-select-actions";

export function BabySelect({
  selection,
  selectedId,
  className
}: {
  selection: BabySelection;
  selectedId: number;
  className?: string;
}) {
  const { babies, families } = selection;
  const [requestedId, setRequestedId] = useState(selectedId);
  const { pending, error, run } = useServerAction();

  return (
    <div>
      <div
        className={cn(
          "relative inline-flex max-w-full items-center rounded-full",
          className
        )}
      >
        <select
          aria-label="아기 선택"
          disabled={pending}
          // 실패하면 화면에 보이는 기록의 주인으로 되돌아간다.
          value={pending ? requestedId : selectedId}
          onChange={(event) => {
            const id = Number(event.target.value);
            setRequestedId(id);
            run(() => selectBaby(id));
          }}
          className="h-11 min-w-0 max-w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-10 pl-4 font-extrabold text-lg disabled:opacity-60"
        >
          {families.length > 1 ? (
            families.map((family) => (
              <optgroup
                key={family.id}
                label={family.name}
                className="bg-surface text-ink"
              >
                <BabyOptions
                  babies={babies.filter((baby) => baby.familyId === family.id)}
                />
              </optgroup>
            ))
          ) : (
            <BabyOptions babies={babies} />
          )}
        </select>
        <Chevron
          direction="down"
          className="pointer-events-none absolute right-3"
        />
      </div>
      {error && (
        <p
          role="alert"
          className="mt-2 rounded-2xl bg-danger-tint p-4 text-danger text-sm"
        >
          아기를 바꾸지 못했어요. 연결을 확인하고 다시 골라 주세요.
        </p>
      )}
    </div>
  );
}

function BabyOptions({ babies }: { babies: Baby[] }) {
  return babies.map((baby) => (
    <option key={baby.id} value={baby.id} className="bg-surface text-ink">
      {baby.name}
    </option>
  ));
}
