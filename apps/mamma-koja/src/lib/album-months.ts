import { toDateKey, toMonthKey } from "./time";

export type AlbumMonth<Photo> = { monthKey: string; photos: Photo[] };

/** 찍은 달끼리 묶는다. 받은 순서를 그대로 둔다. */
export function groupByMonth<Photo extends { takenAt: number }>(
  photos: Photo[]
): AlbumMonth<Photo>[] {
  const months = new Map<string, Photo[]>();
  for (const photo of photos) {
    const monthKey = toMonthKey(toDateKey(photo.takenAt));
    const month = months.get(monthKey);
    if (month) month.push(photo);
    else months.set(monthKey, [photo]);
  }
  return Array.from(months, ([monthKey, grouped]) => ({
    monthKey,
    photos: grouped
  }));
}
