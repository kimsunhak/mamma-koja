"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { Invite } from "@/lib/api/family-types";
import { MAX_FAMILY_NAME_LENGTH } from "@/lib/family-input";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { createFamily, joinFamily } from "./family-actions";

export function AcceptInvite({
  token,
  kind
}: {
  token: string;
  kind: Invite["kind"];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const { pending, error, run } = useServerAction();
  const createsFamily = kind === "family";

  function submit(event: FormEvent) {
    event.preventDefault();
    run(
      () => (createsFamily ? createFamily(token, name) : joinFamily(token)),
      // 새 가족은 아기부터 넣어야 기록할 수 있다.
      () => router.replace(createsFamily ? "/settings" : "/")
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 text-left">
      {createsFamily && (
        <div>
          <label
            htmlFor="family-name"
            className="mb-2 block font-bold text-muted text-sm"
          >
            가족 이름
          </label>
          <input
            id="family-name"
            autoComplete="off"
            maxLength={MAX_FAMILY_NAME_LENGTH}
            placeholder="예: 콩이네"
            className="h-14 w-full rounded-2xl bg-page px-4 text-ink outline-none placeholder:text-muted/60 focus:outline-2 focus:outline-accent"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      )}
      <ErrorMessage>{error}</ErrorMessage>
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-60"
      >
        {createsFamily ? "가족 만들기" : "가족으로 들어가기"}
      </button>
    </form>
  );
}
