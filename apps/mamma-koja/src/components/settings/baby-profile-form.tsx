"use client";

import { type FormEvent, useState } from "react";
import type { BabyProfile } from "@/lib/api/baby-profile-types";
import { MAX_NAME_LENGTH } from "@/lib/baby-profile-input";
import { useServerAction } from "../use-server-action";
import { saveBabyProfile } from "./baby-profile-actions";
import { BirthDateField } from "./birth-date-field";

export function BabyProfileForm({
  profile,
  today
}: {
  profile: BabyProfile | null;
  today: string;
}) {
  const [name, setName] = useState(profile?.name ?? "");
  const [birthDate, setBirthDate] = useState(profile?.birthDate ?? null);
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useServerAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    run(
      () => saveBabyProfile({ name, birthDate }),
      () => setSaved(true)
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-3xl bg-surface p-4 shadow-card"
    >
      <div>
        <label
          htmlFor="baby-name"
          className="mb-2 block font-bold text-muted text-sm"
        >
          이름
        </label>
        <input
          id="baby-name"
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
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-accent font-display text-lg text-on-accent disabled:opacity-60"
      >
        {pending ? "저장하는 중" : "저장"}
      </button>
      <p role="status" className="text-center min-h-5 text-muted text-sm">
        {saved && "저장했어요."}
      </p>
    </form>
  );
}
