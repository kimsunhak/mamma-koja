export type BabyProfile = {
  name: string;
  /** YYYY-MM-DD */
  birthDate: string;
};

export type Baby = BabyProfile & { id: number };

export type BabyWithRecordCount = Baby & { recordCount: number };

/** 기록의 주인. 아기 정보를 넣기 전에 남긴 기록이면 null 이다. */
export type RecordOwner = Baby["id"] | null;

export type BabySelection = {
  babies: Baby[];
  /** 이 휴대폰에서 고른 아기. 아기 정보를 넣기 전이면 null 이다. */
  selected: Baby | null;
};
