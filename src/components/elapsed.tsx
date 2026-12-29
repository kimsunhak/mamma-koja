"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/time";

const TICK_MS = 10_000;

/** 서버와 연결이 끊겨도 지난 시간이 멈춰 보이지 않도록 휴대폰에서 직접 센다. */
export function Elapsed({
  since,
  renderedAt,
}: {
  since: number;
  renderedAt: number;
}) {
  const [now, setNow] = useState(renderedAt);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  return <>{formatDuration(now - since)}</>;
}
