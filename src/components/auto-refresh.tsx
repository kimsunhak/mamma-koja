"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const REFRESH_MS = 60_000;

async function isServerReachable(): Promise<boolean> {
  try {
    const response = await fetch("/icon.svg", {
      method: "HEAD",
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** 다른 가족이 남긴 기록이 새로고침 없이 보이게 한다. */
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      // 연결이 끊긴 채 router.refresh() 를 부르면 페이지 전체를 다시 불러오려다
      // 입력 중이던 내용이 사라진다.
      if (await isServerReachable()) router.refresh();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
