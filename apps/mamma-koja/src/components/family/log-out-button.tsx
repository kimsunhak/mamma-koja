"use client";

import { useRouter } from "next/navigation";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { logOut } from "./family-actions";

export function LogOutButton() {
  const router = useRouter();
  const { pending, error, run } = useServerAction();
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-surface font-bold text-muted shadow-card disabled:opacity-60"
        onClick={() => run(logOut, () => router.replace("/login"))}
      >
        로그아웃
      </button>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}
