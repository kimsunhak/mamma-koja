"use client";

import { cn } from "@mamma-koja/ui/lib/utils";
import Image from "next/image";
import { useRef } from "react";

/** 크게 볼 때의 크기. 작게 보일 때는 클래스로 줄인다. */
const LARGE_PX = 512;

type Photo = { photoId: string; name: string };

/** 누르면 크게 보여준다. */
export function BabyPhoto({
  photoId,
  name,
  className
}: Photo & { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label={`${name} 사진 크게 보기`}
        className={cn("shrink-0 overflow-hidden rounded-full", className)}
        onClick={() => dialog.current?.showModal()}
      >
        <PhotoImage photoId={photoId} name={name} className="size-full" />
      </button>
      <dialog
        ref={dialog}
        aria-label={`${name} 사진`}
        className="sheet m-auto bg-transparent"
        // 사진이나 바깥 어디를 눌러도 닫힌다.
        onClick={() => dialog.current?.close()}
      >
        <PhotoImage
          photoId={photoId}
          name={name}
          className="size-[min(100vw-2.5rem,100dvh-8rem,32rem)] rounded-3xl"
        />
        <button
          type="button"
          className="mx-auto mt-4 block h-11 rounded-2xl bg-surface px-6 font-bold text-ink"
        >
          닫기
        </button>
      </dialog>
    </>
  );
}

function PhotoImage({
  photoId,
  name,
  className
}: Photo & { className: string }) {
  return (
    <Image
      src={`/api/baby-photos/${photoId}`}
      alt={`${name} 사진`}
      width={LARGE_PX}
      height={LARGE_PX}
      // 이미지 최적화 서버는 로그인 쿠키를 보내지 않아 사진을 읽지 못한다.
      unoptimized
      className={cn("object-cover", className)}
    />
  );
}
