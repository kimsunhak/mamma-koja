import { MAX_PHOTO_BYTES } from "@/lib/baby-photo-input";

/** 크게 보고 확대해도 덜 흐린 크기 */
const PHOTO_PX = 1440;
/** 노이즈가 심한 사진은 첫 품질로 서버 한도를 넘어서, 들어갈 때까지 차례로 낮춘다. */
const JPEG_QUALITIES = [0.85, 0.7, 0.5];

/**
 * 가운데를 정사각형으로 잘라 작은 JPEG 로 다시 만든다. 원본의 촬영 위치 정보도 사라진다.
 * 브라우저가 읽지 못하는 파일이면 null
 */
export async function shrinkPhoto(file: Blob): Promise<Blob | null> {
  let photo: ImageBitmap;
  try {
    photo = await createImageBitmap(file);
  } catch {
    return null;
  }
  const { width, height } = photo;
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, PHOTO_PX);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("사진을 줄일 캔버스를 만들지 못했다");
  // JPEG 에는 투명이 없어서 칠하지 않으면 투명한 곳이 검게 나온다.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    photo,
    (width - side) / 2,
    (height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height
  );
  photo.close();
  let shrunk: Blob | null = null;
  for (const quality of JPEG_QUALITIES) {
    shrunk = await toJpeg(canvas, quality);
    if (shrunk && shrunk.size <= MAX_PHOTO_BYTES) break;
  }
  return shrunk;
}

function toJpeg(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality)
  );
}
