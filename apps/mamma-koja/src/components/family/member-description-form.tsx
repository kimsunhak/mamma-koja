"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import type { Member } from "@/lib/api/family-types";
import { MAX_MEMBER_DESCRIPTION_LENGTH } from "@/lib/family-input";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { describeMember } from "./family-actions";

/** 비우고 저장하면 설명을 지운다. */
export function MemberDescriptionForm({
  familyId,
  member,
  onClose
}: {
  familyId: string;
  member: Member;
  onClose: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState(member.description);
  const { pending, error, run } = useServerAction();

  useEffect(() => input.current?.focus(), []);

  function submit(event: FormEvent) {
    event.preventDefault();
    run(() => describeMember(familyId, member.userId, description), onClose);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor={id} className="block font-bold text-muted text-sm">
        {member.nickname} 님은 누구인가요?
      </label>
      <input
        ref={input}
        id={id}
        autoComplete="off"
        maxLength={MAX_MEMBER_DESCRIPTION_LENGTH}
        placeholder="예: 외할머니"
        className="h-14 w-full rounded-2xl bg-page px-4 text-ink outline-none placeholder:text-muted/60 focus:outline-2 focus:outline-accent"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <ErrorMessage>{error}</ErrorMessage>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="h-11 flex-1 rounded-xl bg-page font-bold text-muted text-sm disabled:opacity-60"
          onClick={onClose}
        >
          취소
        </button>
        <button
          type="submit"
          disabled={pending}
          className="h-11 flex-1 rounded-xl bg-accent font-bold text-on-accent text-sm disabled:opacity-60"
        >
          {pending ? "저장하는 중" : "저장"}
        </button>
      </div>
    </form>
  );
}
