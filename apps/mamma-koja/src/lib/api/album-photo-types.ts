export type AlbumPhoto = {
  id: string;
  takenAt: number;
};

export type NewAlbumPhoto = {
  takenAt: number;
  image: Uint8Array;
  /** 목록에서 보여줄 작은 사진 */
  thumbnail: Uint8Array;
};

export const ALBUM_PHOTO_SIZES = ["large", "thumbnail"] as const;

export type AlbumPhotoSize = (typeof ALBUM_PHOTO_SIZES)[number];
