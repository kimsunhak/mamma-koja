import { fromClockTime } from "./time";

const JPEG_START = 0xffd8;
const EXIF_SEGMENT = 0xffe1;
const EXIF_HEADER = "Exif\0\0";
const LITTLE_ENDIAN = 0x4949;
const ENTRY_BYTES = 12;
const EXIF_DIRECTORY_TAG = 0x8769;
const TAKEN_AT_TAG = 0x9003;
/** `YYYY:MM:DD HH:MM:SS` */
const TAKEN_AT_LENGTH = 19;

/**
 * 사진(JPEG)에 적힌 촬영 시각. 시간대가 적혀 있지 않아 한국 시간으로 읽는다.
 * 적혀 있지 않거나 읽을 수 없으면 null
 */
export function readTakenAt(photo: ArrayBuffer): number | null {
  try {
    return findTakenAt(new DataView(photo));
  } catch (error) {
    // 잘리거나 망가진 사진 정보는 사진의 끝을 넘어 읽게 만든다.
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function findTakenAt(view: DataView): number | null {
  if (view.byteLength < 2 || view.getUint16(0) !== JPEG_START) return null;
  let offset = 2;
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset);
    // 표시가 아니면 사진 정보가 끝나고 화소가 시작된 것이다.
    if (marker >> 8 !== 0xff) return null;
    const content = offset + 4;
    if (
      marker === EXIF_SEGMENT &&
      readText(view, content, EXIF_HEADER.length) === EXIF_HEADER
    ) {
      return readExif(view, content + EXIF_HEADER.length);
    }
    offset += 2 + view.getUint16(offset + 2);
  }
  return null;
}

/** 사진 정보 안의 위치는 모두 `start` 부터 센다. */
function readExif(view: DataView, start: number): number | null {
  const little = view.getUint16(start) === LITTLE_ENDIAN;
  const valueOf = (directory: number, tag: number): number | null => {
    const count = view.getUint16(start + directory, little);
    for (let index = 0; index < count; index++) {
      const entry = start + directory + 2 + index * ENTRY_BYTES;
      if (view.getUint16(entry, little) === tag) {
        return view.getUint32(entry + 8, little);
      }
    }
    return null;
  };

  const exifDirectory = valueOf(
    view.getUint32(start + 4, little),
    EXIF_DIRECTORY_TAG
  );
  if (exifDirectory === null) return null;
  const takenAt = valueOf(exifDirectory, TAKEN_AT_TAG);
  if (takenAt === null) return null;
  const [date, time] = readText(view, start + takenAt, TAKEN_AT_LENGTH).split(
    " "
  );
  return fromClockTime(date!.replaceAll(":", "-"), time ?? "");
}

function readText(view: DataView, offset: number, length: number): string {
  return Array.from({ length }, (_, index) =>
    String.fromCharCode(view.getUint8(offset + index))
  ).join("");
}
