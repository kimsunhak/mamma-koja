"use client";

import { type PointerEvent, useRef, useState } from "react";
import { moveZoom, NO_ZOOM, type Point } from "@/lib/photo-zoom";

function pointIn(event: PointerEvent<HTMLElement>): Point {
  const frame = event.currentTarget.getBoundingClientRect();
  return {
    x: event.clientX - frame.left - frame.width / 2,
    y: event.clientY - frame.top - frame.height / 2
  };
}

/** 두 손가락으로 확대하고 한 손가락으로 옮긴다. `handlers` 는 확대되지 않는 바깥 칸에 붙인다. */
export function usePinchZoom() {
  const [zoom, setZoom] = useState(NO_ZOOM);
  const fingers = useRef(new Map<number, Point>());

  function lift(event: PointerEvent<HTMLElement>) {
    fingers.current.delete(event.pointerId);
  }

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // 손가락이 칸 밖으로 나가도 계속 따라간다.
      event.currentTarget.setPointerCapture(event.pointerId);
      fingers.current.set(event.pointerId, pointIn(event));
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (!fingers.current.has(event.pointerId)) return;
      const before = [...fingers.current.values()];
      fingers.current.set(event.pointerId, pointIn(event));
      const after = [...fingers.current.values()];
      const frameSize = event.currentTarget.clientWidth;
      setZoom((current) => moveZoom(current, before, after, frameSize));
    },
    onPointerUp: lift,
    onPointerCancel: lift
  };

  function reset() {
    fingers.current.clear();
    setZoom(NO_ZOOM);
  }

  return { zoom, handlers, reset };
}
