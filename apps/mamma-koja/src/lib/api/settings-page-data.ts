import { toDateKey } from "@/lib/time";
import type { BabyWithRecordCount } from "./baby-types";
import { getRepositories } from "./database-client";
import type { Family, Member } from "./family-types";
import type { Viewer } from "./user-types";
import { requireViewer } from "./viewer";

export type FamilySettings = Family & {
  babies: BabyWithRecordCount[];
  members: Member[];
};

export type SettingsPageData = {
  today: string;
  viewer: Viewer;
  families: FamilySettings[];
};

export async function getSettingsPageData(): Promise<SettingsPageData> {
  const viewer = await requireViewer();
  const repositories = await getRepositories();
  const [families, babies, recordCounts] = await Promise.all([
    repositories.families.list(viewer.id),
    repositories.babies.list(viewer.id),
    repositories.records.countByBaby(viewer.id)
  ]);
  return {
    today: toDateKey(Date.now()),
    viewer,
    families: await Promise.all(
      families.map(async (family) => ({
        ...family,
        members: await repositories.families.listMembers(viewer.id, family.id),
        babies: babies
          .filter((baby) => baby.familyId === family.id)
          .map((baby) => ({
            ...baby,
            recordCount: recordCounts.get(baby.id) ?? 0
          }))
      }))
    )
  };
}
