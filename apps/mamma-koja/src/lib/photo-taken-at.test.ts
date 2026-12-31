import { describe, expect, it } from "vitest";
import { readTakenAt } from "./photo-taken-at";

/** 촬영 시각만 적힌 JPEG 의 앞부분 */
function jpegTakenAt(text: string, little = false): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(100));
  const write = (offset: number, value: string) =>
    [...value].forEach((letter, index) =>
      view.setUint8(offset + index, letter.charCodeAt(0))
    );
  view.setUint16(0, 0xffd8);
  // 사진 정보보다 먼저 나오는 다른 정보
  view.setUint16(2, 0xffe0);
  view.setUint16(4, 4);
  view.setUint16(8, 0xffe1);
  view.setUint16(10, 90);
  write(12, "Exif\0\0");
  const start = 18;
  write(start, little ? "II" : "MM");
  view.setUint16(start + 2, 42, little);
  view.setUint32(start + 4, 8, little);
  const writeEntry = (directory: number, tag: number, value: number) => {
    view.setUint16(start + directory, 1, little);
    view.setUint16(start + directory + 2, tag, little);
    view.setUint32(start + directory + 10, value, little);
  };
  writeEntry(8, 0x8769, 26);
  writeEntry(26, 0x9003, 44);
  write(start + 44, text);
  return view.buffer;
}

describe("readTakenAt", () => {
  it("사진에 적힌 촬영 시각을 한국 시간으로 읽는다", () => {
    const expected = Date.parse("2026-12-29T21:05:09+09:00");
    expect(readTakenAt(jpegTakenAt("2026:12:29 21:05:09"))).toBe(expected);
    expect(readTakenAt(jpegTakenAt("2026:12:29 21:05:09", true))).toBe(
      expected
    );
  });

  it("시각이 비어 있거나 없는 날짜면 null", () => {
    expect(readTakenAt(jpegTakenAt("0000:00:00 00:00:00"))).toBeNull();
    expect(readTakenAt(jpegTakenAt("    :  :     :  :  "))).toBeNull();
    expect(readTakenAt(jpegTakenAt("2026:02:30 10:00:00"))).toBeNull();
  });

  it("사진 정보가 없거나 잘렸으면 null", () => {
    expect(readTakenAt(new ArrayBuffer(0))).toBeNull();
    expect(readTakenAt(new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer)).toBe(
      null
    );
    const whole = jpegTakenAt("2026:12:29 21:05:09");
    for (let length = 0; length < 80; length++) {
      expect(readTakenAt(whole.slice(0, length))).toBeNull();
    }
  });
});
