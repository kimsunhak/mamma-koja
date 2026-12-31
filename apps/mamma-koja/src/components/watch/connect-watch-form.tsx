"use client";

import { type FormEvent, useId, useState } from "react";
import { WATCH_CODE_LENGTH } from "@/lib/watch-code";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { connectWatch } from "./watch-actions";

export function ConnectWatchForm() {
  const id = useId();
  const [code, setCode] = useState("");
  const [connected, setConnected] = useState(false);
  const { pending, error, run } = useServerAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    setConnected(false);
    run(
      () => connectWatch(code),
      () => {
        setCode("");
        setConnected(true);
      }
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-3xl bg-surface p-5 shadow-card"
    >
      <div>
        <label htmlFor={id} className="mb-2 block font-bold text-muted text-sm">
          워치에 보이는 숫자 {WATCH_CODE_LENGTH}자리
        </label>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          maxLength={WATCH_CODE_LENGTH}
          placeholder={"0".repeat(WATCH_CODE_LENGTH)}
          aria-describedby={`${id}-description`}
          className="h-14 w-full rounded-2xl bg-page px-4 font-extrabold text-2xl text-ink tabular-nums tracking-widest outline-none placeholder:text-muted/60 focus:outline-2 focus:outline-accent"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
        />
      </div>
      <p id={`${id}-description`} className="text-muted text-sm">
        내 애플워치에서 맘마코자를 열면 숫자가 보여요. 다른 사람이 보내 준
        숫자는 넣지 마세요.
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-60"
      >
        {pending ? "연결하는 중" : "연결하기"}
      </button>
      <p role="status" className="text-center text-muted text-sm empty:hidden">
        {connected && "워치를 연결했어요. 잠시 뒤 워치 화면이 바뀌어요."}
      </p>
    </form>
  );
}
