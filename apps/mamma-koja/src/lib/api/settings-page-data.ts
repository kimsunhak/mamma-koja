import { toDateKey } from "@/lib/time";
import type { BabyProfile } from "./baby-profile-types";
import { getBabyProfileRepository } from "./database-client";

export type SettingsPageData = {
  today: string;
  babyProfile: BabyProfile | null;
};

export function getSettingsPageData(): SettingsPageData {
  return {
    today: toDateKey(Date.now()),
    babyProfile: getBabyProfileRepository().find()
  };
}
