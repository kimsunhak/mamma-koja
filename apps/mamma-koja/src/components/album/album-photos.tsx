"use client";

import Image from "next/image";
import { useState } from "react";
import { groupByMonth } from "@/lib/album-months";
import type { AlbumPhoto } from "@/lib/api/album-photo-types";
import { formatDateWithYear, formatMonth, toDateKey } from "@/lib/time";
import { ConfirmDialog } from "../confirm-dialog";
import { PhotoViewer } from "../photo/photo-viewer";
import { Section } from "../section";
import { removeAlbumPhoto } from "./album-actions";

const dateOf = (photo: AlbumPhoto) =>
  formatDateWithYear(toDateKey(photo.takenAt));

/** 달마다 모아 보여준다. 누르면 크게 보고 지울 수 있다. */
export function AlbumPhotos({ photos }: { photos: AlbumPhoto[] }) {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // 다른 가족이 먼저 지운 사진은 닫힌다.
  const opened = photos.find((photo) => photo.id === openedId);

  function close() {
    setOpenedId(null);
    setConfirming(false);
  }

  if (photos.length === 0) {
    return <p className="text-muted">아직 올린 사진이 없어요.</p>;
  }
  return (
    <>
      {groupByMonth(photos).map(({ monthKey, photos: monthPhotos }) => (
        <Section key={monthKey} title={formatMonth(monthKey)}>
          <ul className="grid grid-cols-3 gap-1">
            {monthPhotos.map((photo) => (
              <li key={photo.id}>
                <button
                  type="button"
                  aria-label={`${dateOf(photo)} 사진 크게 보기`}
                  className="relative block aspect-square w-full overflow-hidden rounded-lg bg-surface"
                  onClick={() => {
                    setConfirming(false);
                    setOpenedId(photo.id);
                  }}
                >
                  <Image
                    src={`/api/album-photos/${photo.id}/thumbnail`}
                    alt=""
                    fill
                    // 이미지 최적화 서버는 로그인 쿠키를 보내지 않아 사진을 읽지 못한다.
                    unoptimized
                    className="object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      {opened && (
        <PhotoViewer
          src={`/api/album-photos/${opened.id}/large`}
          label={`${dateOf(opened)} 사진`}
          frameClassName="h-[calc(100dvh-10rem)] w-[min(100vw-2.5rem,32rem)]"
          onClose={close}
        >
          <span className="flex h-11 items-center rounded-2xl bg-surface px-4 text-ink text-sm">
            {dateOf(opened)}
          </span>
          <button
            type="button"
            className="h-11 rounded-2xl bg-danger-tint px-5 font-bold text-danger"
            onClick={(event) => {
              // 바깥을 누른 것으로 보고 사진을 닫지 않게 한다.
              event.stopPropagation();
              setConfirming(true);
            }}
          >
            지우기
          </button>
        </PhotoViewer>
      )}
      {opened && confirming && (
        <ConfirmDialog
          title="이 사진을 지울까요?"
          description="가족 모두의 앨범에서 사라지고, 되돌릴 수 없어요."
          confirmLabel="지우기"
          onConfirm={() => removeAlbumPhoto(opened.id)}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
