/** 미리보기와 더해도 서버 액션이 받는 요청 한도 1MB 보다 작아야 안내 문구를 보여줄 수 있다. */
export const MAX_PHOTO_BYTES = 900_000;
export const MAX_THUMBNAIL_BYTES = 100_000;

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

export type ParsePhotoResult =
  { ok: true; image: Uint8Array } | { ok: false; message: string };

/** 화면이 줄여 보낸 JPEG 만 받는다. */
export async function parsePhoto(
  raw: unknown,
  maxBytes = MAX_PHOTO_BYTES
): Promise<ParsePhotoResult> {
  if (!(raw instanceof Blob)) {
    return { ok: false, message: "사진을 골라 주세요." };
  }
  if (raw.size > maxBytes) {
    return { ok: false, message: "사진이 너무 커요. 다른 사진을 골라 주세요." };
  }
  const image = new Uint8Array(await raw.arrayBuffer());
  const isJpeg = JPEG_SIGNATURE.every((byte, index) => image[index] === byte);
  return isJpeg
    ? { ok: true, image }
    : { ok: false, message: "쓸 수 없는 사진이에요. 다른 사진을 골라 주세요." };
}
