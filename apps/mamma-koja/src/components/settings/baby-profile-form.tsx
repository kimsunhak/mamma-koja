"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";
import type { BabyProfile } from "@/lib/api/baby-types";
import {
  type BabyProfileInput,
  MAX_NAME_LENGTH
} from "@/lib/baby-profile-input";
import type { ActionResult } from "../action-result";
import { useServerAction } from "../use-server-action";
import { BirthDateField } from "./birth-date-field";

export function BabyProfileForm({
  label,
  profile,
  today,
  save,
  onSaved,
  children
}: {
  label: string;
  profile: BabyProfile | null;
  today: string;
  save: (input: BabyProfileInput) => Promise<ActionResult>;
  onSaved?: () => void;
  /** 저장 버튼 옆에 둘 버튼 */
  children?: ReactNode;
}) {
  const nameId = useId();
  const [name, setName] = useState(profile?.name ?? "");
  const [birthDate, setBirthDate] = useState(profile?.birthDate ?? null);
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useServerAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    run(
      () => save({ name, birthDate }),
      () => {
        setSaved(true);
        onSaved?.();
      }
    );
  }

  return (
    <form
      onSubmit={submit}
      aria-label={label}
      className="space-y-6 rounded-3xl bg-surface p-5 shadow-card"
    >
      <div>
        <label
          htmlFor={nameId}
          className="mb-2 block font-bold text-muted text-sm"
        >
          이름
        </label>
        <input
          id={nameId}
          autoComplete="off"
          maxLength={MAX_NAME_LENGTH}
          placeholder="이름이나 태명"
          className="h-14 w-full rounded-2xl bg-page px-4 text-ink outline-none placeholder:text-muted/60 focus:outline-2 focus:outline-accent"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setSaved(false);
          }}
        />
      </div>

      <BirthDateField
        value={birthDate}
        today={today}
        onChange={(dateKey) => {
          setBirthDate(dateKey);
          setSaved(false);
        }}
      />

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-danger-tint p-4 text-danger text-sm"
        >
          {error}
        </p>
      )}
      <div>
        <div className="flex gap-2">
          {children}
          <button
            type="submit"
            disabled={pending}
            className="h-14 flex-1 rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-60"
          >
            {pending ? "저장하는 중" : "저장"}
          </button>
        </div>
        <p
          role="status"
          className="text-center text-muted text-sm not-empty:mt-3"
        >
          {saved && "저장했어요."}
        </p>
      </div>
    </form>
  );
}
