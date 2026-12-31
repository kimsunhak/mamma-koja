import { describe, expect, it } from "vitest";
import { MAX_PHOTO_BYTES, parseBabyPhoto } from "./baby-photo-input";

const JPEG_HEADER = [0xff, 0xd8, 0xff];

function jpegOf(size: number): Blob {
  const bytes = new Uint8Array(size);
  bytes.set(JPEG_HEADER);
  return new Blob([bytes], { type: "image/jpeg" });
}

describe("parseBabyPhoto", () => {
  it("허용한 크기의 JPEG 를 받는다", async () => {
    const result = await parseBabyPhoto(jpegOf(MAX_PHOTO_BYTES));
    expect(result.ok && result.image.byteLength).toBe(MAX_PHOTO_BYTES);
  });

  it("너무 큰 사진은 받지 않는다", async () => {
    expect(await parseBabyPhoto(jpegOf(MAX_PHOTO_BYTES + 1))).toMatchObject({
      ok: false
    });
  });

  it("JPEG 라고 적혀 있어도 내용이 다르면 받지 않는다", async () => {
    const html = new Blob(["<script>"], { type: "image/jpeg" });
    expect(await parseBabyPhoto(html)).toMatchObject({ ok: false });
    expect(await parseBabyPhoto(new Blob([]))).toMatchObject({ ok: false });
  });

  it("파일이 아닌 값은 받지 않는다", async () => {
    expect(await parseBabyPhoto("사진")).toMatchObject({ ok: false });
  });
});
