import type { Family } from "./family-types";

export type BabyProfile = {
  name: string;
  /** YYYY-MM-DD */
  birthDate: string;
};

export type Baby = BabyProfile & {
  id: number;
  familyId: string;
  /** 사진을 바꾸면 달라진다. 사진이 없으면 null */
  photoId: string | null;
};

export type BabyWithCounts = Baby & {
  recordCount: number;
  albumPhotoCount: number;
};

export type BabySelection = {
  babies: Baby[];
  families: Family[];
  /** 이 휴대폰에서 고른 아기. 아기 정보를 넣기 전이면 null 이다. */
  selected: Baby | null;
};
