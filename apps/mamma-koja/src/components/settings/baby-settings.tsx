"use client";

import { useState } from "react";
import type { BabyWithRecordCount } from "@/lib/api/baby-types";
import { BabyPhotoField } from "./baby-photo-field";
import { addBaby, updateBaby } from "./baby-profile-actions";
import { BabyProfileForm } from "./baby-profile-form";
import { RemoveBabyButton } from "./remove-baby-button";

export function BabySettings({
  familyId,
  babies,
  canRemove,
  today
}: {
  familyId: string;
  babies: BabyWithRecordCount[];
  canRemove: boolean;
  today: string;
}) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const isFirstBaby = babies.length === 0;

  return (
    <div className="space-y-4">
      {babies.map((baby) => (
        <BabyProfileForm
          key={baby.id}
          label={`${baby.name} 정보`}
          profile={baby}
          today={today}
          save={(input) => updateBaby(baby.id, input)}
          photo={<BabyPhotoField baby={baby} />}
        >
          {canRemove && babies.length > 1 && <RemoveBabyButton baby={baby} />}
        </BabyProfileForm>
      ))}

      {isFirstBaby || adding ? (
        <BabyProfileForm
          key="new"
          label="새 아기 정보"
          profile={null}
          today={today}
          save={(input) => addBaby(familyId, input)}
          onSaved={() => {
            setAdding(false);
            setAdded(true);
          }}
        >
          {!isFirstBaby && (
            <button
              type="button"
              className="h-14 rounded-2xl bg-page px-5 font-bold text-muted"
              onClick={() => setAdding(false)}
            >
              취소
            </button>
          )}
        </BabyProfileForm>
      ) : (
        <button
          type="button"
          className="h-14 w-full rounded-2xl bg-accent-tint font-bold text-accent"
          onClick={() => {
            setAdding(true);
            setAdded(false);
          }}
        >
          아기 추가
        </button>
      )}
      <p role="status" className="text-center text-muted text-sm">
        {added && "아기를 추가했어요."}
      </p>
    </div>
  );
}
