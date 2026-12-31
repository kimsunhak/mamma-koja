import type { ActionFailure } from "../action-result";

/** 노이즈가 심한 사진은 첫 품질로 서버 한도를 넘어서, 들어갈 때까지 차례로 낮춘다. */
const JPEG_QUALITIES = [0.85, 0.7, 0.5, 0.35];

export const UNREADABLE_PHOTO: ActionFailure = {
  ok: false,
  message: "이 파일은 사진으로 열 수 없어요. 다른 사진을 골라 주세요."
};

/** 브라우저가 읽지 못하는 파일이면 null. 다 쓰면 `close()` 로 메모리를 비운다. */
export async function openPhoto(file: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    return null;
  }
}

/** 가운데를 정사각형으로 자르고 줄인다. 원본의 촬영 위치 정보도 사라진다. */
export function toSquareJpeg(
  photo: ImageBitmap,
  maxPx: number,
  maxBytes: number
): Promise<Blob> {
  const side = Math.min(photo.width, photo.height);
  return toJpeg(photo, { width: side, height: side }, maxPx, maxBytes);
}

/** 자르지 않고 긴 쪽을 맞춰 줄인다. 원본의 촬영 위치 정보도 사라진다. */
export function toWholeJpeg(
  photo: ImageBitmap,
  maxPx: number,
  maxBytes: number
): Promise<Blob> {
  return toJpeg(photo, photo, maxPx, maxBytes);
}

/** 사진 가운데의 `area` 만 남긴다. */
async function toJpeg(
  photo: ImageBitmap,
  area: { width: number; height: number },
  maxPx: number,
  maxBytes: number
): Promise<Blob> {
  const { width, height } = area;
  const scale = Math.min(1, maxPx / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("사진을 줄일 캔버스를 만들지 못했다");
  // JPEG 에는 투명이 없어서 칠하지 않으면 투명한 곳이 검게 나온다.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    photo,
    (photo.width - width) / 2,
    (photo.height - height) / 2,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  let shrunk: Blob | null = null;
  for (const quality of JPEG_QUALITIES) {
    shrunk = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (shrunk && shrunk.size <= maxBytes) break;
  }
  if (!shrunk) throw new Error("사진을 JPEG 로 만들지 못했다");
  return shrunk;
}
