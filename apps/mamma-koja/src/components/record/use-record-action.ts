"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "./record-actions";

export function useRecordAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      setError(null);
      let result: ActionResult;
      try {
        result = await action();
      } catch {
        result = {
          ok: false,
          message:
            "서버에 연결하지 못해 저장하지 않았어요. 연결을 확인하고 다시 눌러 주세요."
        };
      }
      if (result.ok) onSuccess?.();
      else setError(result.message);
    });
  }

  return { pending, error, run };
}
