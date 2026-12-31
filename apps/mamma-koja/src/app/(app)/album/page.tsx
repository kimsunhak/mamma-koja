import Link from "next/link";
import { connection } from "next/server";
import { AlbumPhotos } from "@/components/album/album-photos";
import { UploadPhotosButton } from "@/components/album/upload-photos-button";
import { BabySelect } from "@/components/baby/baby-select";
import { getAlbumPageData } from "@/lib/api/album-page-data";
import { ALBUM_STEP, parseAlbumLimit } from "@/lib/album-limit";

export default async function AlbumPage({ searchParams }: PageProps<"/album">) {
  await connection();
  const limit = parseAlbumLimit((await searchParams).limit);
  const { babySelection, photos, hasMore } = await getAlbumPageData(limit);
  const { babies, selected } = babySelection;

  return (
    <main className="space-y-8 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <h1 className="font-extrabold text-2xl">앨범</h1>
      {selected ? (
        <>
          <div className="space-y-4">
            {babies.length > 1 && (
              <BabySelect
                selection={babySelection}
                selectedId={selected.id}
                className="bg-surface shadow-card"
              />
            )}
            {/* 아기를 바꾸면 앞 아기의 실패 문구를 남기지 않는다. */}
            <UploadPhotosButton key={selected.id} babyId={selected.id} />
          </div>
          <AlbumPhotos photos={photos} />
          {hasMore && (
            <Link
              href={`/album?limit=${limit + ALBUM_STEP}`}
              scroll={false}
              className="flex h-14 items-center justify-center rounded-2xl bg-accent-tint font-bold text-accent"
            >
              더 보기
            </Link>
          )}
        </>
      ) : (
        <p className="text-muted">
          &quot;설정&quot;에서 아기를 추가하면 사진을 올릴 수 있어요.
        </p>
      )}
    </main>
  );
}
