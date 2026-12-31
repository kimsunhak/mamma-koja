"use client";

import { cn } from "@mamma-koja/ui/lib/utils";
import Image from "next/image";
import { type ReactNode, useEffect, useRef } from "react";
import { usePinchZoom } from "./use-pinch-zoom";

/** 사진을 크게 보여주고 두 손가락으로 확대한다. 사진 바깥이나 닫기를 누르면 닫힌다. */
export function PhotoViewer({
  src,
  label,
  frameClassName,
  onClose,
  children
}: {
  src: string;
  label: string;
  /** 사진을 담을 칸의 크기 */
  frameClassName: string;
  onClose: () => void;
  /** 닫기 옆에 놓을 버튼 */
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { zoom, handlers } = usePinchZoom();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className="sheet m-auto bg-transparent"
      onClick={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div
        {...handlers}
        // 확대하던 손가락을 떼는 것을 닫으려고 누른 것으로 보지 않게 한다.
        onClick={(event) => event.stopPropagation()}
        className={cn("touch-none overflow-hidden rounded-3xl", frameClassName)}
      >
        <div
          className="relative size-full"
          style={{
            transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`
          }}
        >
          <Image
            src={src}
            alt={label}
            fill
            // 이미지 최적화 서버는 로그인 쿠키를 보내지 않아 사진을 읽지 못한다.
            unoptimized
            draggable={false}
            className="object-contain"
          />
        </div>
      </div>
      <div className="mt-4 flex justify-center gap-2">
        {children}
        <button
          type="button"
          className="h-11 rounded-2xl bg-surface px-6 font-bold text-ink"
          onClick={onClose}
        >
          닫기
        </button>
      </div>
    </dialog>
  );
}
