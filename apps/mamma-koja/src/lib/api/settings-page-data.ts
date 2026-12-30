import { toDateKey } from "@/lib/time";
import type { BabyWithRecordCount } from "./baby-types";
import { getBabyRepository, getRecordRepository } from "./database-client";

export type SettingsPageData = {
  today: string;
  babies: BabyWithRecordCount[];
};

export function getSettingsPageData(): SettingsPageData {
  const records = getRecordRepository();
  return {
    today: toDateKey(Date.now()),
    babies: getBabyRepository()
      .list()
      .map((baby) => ({ ...baby, recordCount: records.count(baby.id) }))
  };
}
