/** 한 번에 더 보여주는 사진 수 */
export const ALBUM_STEP = 60;

/** 주소에 적힌 개수가 없거나 잘못됐으면 처음 개수로 보여준다. */
export function parseAlbumLimit(raw: string | string[] | undefined): number {
  const limit = Number(raw);
  return Number.isSafeInteger(limit) && limit > ALBUM_STEP ? limit : ALBUM_STEP;
}
