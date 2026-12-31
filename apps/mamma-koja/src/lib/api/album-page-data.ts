import type { AlbumPhoto } from "./album-photo-types";
import { getBabySelection } from "./baby-selection";
import type { BabySelection } from "./baby-types";
import { getRepositories } from "./database-client";
import { requireViewer } from "./viewer";

export type AlbumPageData = {
  babySelection: BabySelection;
  photos: AlbumPhoto[];
  hasMore: boolean;
};

export async function getAlbumPageData(limit: number): Promise<AlbumPageData> {
  const viewer = await requireViewer();
  const babySelection = await getBabySelection(viewer.id);
  const { selected } = babySelection;
  const { albumPhotos } = getRepositories();
  // 한 장을 더 읽어 뒤에 사진이 남았는지 안다.
  const photos = selected
    ? await albumPhotos.list(viewer.id, selected.id, limit + 1)
    : [];
  return {
    babySelection,
    photos: photos.slice(0, limit),
    hasMore: photos.length > limit
  };
}
