"use client";

import { cn } from "@mamma-koja/ui/lib/utils";
import Image from "next/image";
import { useState } from "react";
import { PhotoViewer } from "../photo/photo-viewer";

/** 가장 크게 놓이는 자리의 크기. 실제 크기는 클래스로 정한다. */
const THUMBNAIL_PX = 80;

/** 누르면 크게 보여준다. */
export function BabyPhoto({
  photoId,
  name,
  className
}: {
  photoId: string;
  name: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const src = `/api/baby-photos/${photoId}`;
  const label = `${name} 사진`;
  return (
    <>
      <button
        type="button"
        aria-label={`${label} 크게 보기`}
        className={cn("shrink-0 overflow-hidden rounded-full", className)}
        onClick={() => setOpen(true)}
      >
        <Image
          src={src}
          alt={label}
          width={THUMBNAIL_PX}
          height={THUMBNAIL_PX}
          // 이미지 최적화 서버는 로그인 쿠키를 보내지 않아 사진을 읽지 못한다.
          unoptimized
          className="size-full object-cover"
        />
      </button>
      {open && (
        <PhotoViewer
          src={src}
          label={label}
          frameClassName="size-[min(100vw-2.5rem,100dvh-8rem,32rem)]"
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
