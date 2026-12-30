"use client";

import { useState } from "react";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import type { InviteLinkResult } from "./family-actions";

export function InviteLink({
  label,
  description,
  create
}: {
  label: string;
  description: string;
  create: () => Promise<InviteLinkResult>;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { pending, error, run } = useServerAction();

  async function send(link: string) {
    if (!navigator.share) {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      return;
    }
    try {
      await navigator.share({ title: "맘마코자 초대", url: link });
    } catch (reason) {
      // 공유 창을 그냥 닫은 것은 실패가 아니다.
      if (!(reason instanceof DOMException && reason.name === "AbortError")) {
        throw reason;
      }
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-accent-tint font-bold text-accent disabled:opacity-60"
        onClick={() =>
          run(create, (result) => {
            setUrl(result.url);
            setCopied(false);
          })
        }
      >
        {label}
      </button>
      <ErrorMessage>{error}</ErrorMessage>
      {url && (
        <div className="rounded-3xl bg-surface p-5 shadow-card">
          <p className="text-muted text-sm">{description}</p>
          <label className="mt-3 block">
            <span className="sr-only">초대 링크</span>
            <input
              readOnly
              value={url}
              className="h-14 w-full rounded-2xl bg-page px-4 text-ink"
              onFocus={(event) => event.target.select()}
            />
          </label>
          <button
            type="button"
            className="mt-3 h-14 w-full rounded-2xl bg-accent font-bold text-on-accent"
            onClick={() => send(url)}
          >
            링크 보내기
          </button>
          <p
            role="status"
            className="text-center text-muted text-sm not-empty:mt-3"
          >
            {copied && "링크를 복사했어요. 메시지에 붙여 넣어 주세요."}
          </p>
        </div>
      )}
    </div>
  );
}
