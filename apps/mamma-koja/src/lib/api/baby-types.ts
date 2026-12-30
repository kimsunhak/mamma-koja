import type { Family } from "./family-types";

export type BabyProfile = {
  name: string;
  /** YYYY-MM-DD */
  birthDate: string;
};

export type Baby = BabyProfile & { id: number; familyId: string };

export type BabyWithRecordCount = Baby & { recordCount: number };

export type BabySelection = {
  babies: Baby[];
  families: Family[];
  /** 이 휴대폰에서 고른 아기. 아기 정보를 넣기 전이면 null 이다. */
  selected: Baby | null;
};
