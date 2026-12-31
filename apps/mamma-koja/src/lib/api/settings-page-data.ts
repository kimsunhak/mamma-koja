import { toDateKey } from "@/lib/time";
import type { BabyWithCounts } from "./baby-types";
import { getRepositories } from "./database-client";
import type { Family, Member } from "./family-types";
import type { Viewer } from "./user-types";
import { requireViewer } from "./viewer";
import type { Watch } from "./watch-types";

export type FamilySettings = Family & {
  babies: BabyWithCounts[];
  members: Member[];
};

export type SettingsPageData = {
  today: string;
  viewer: Viewer;
  families: FamilySettings[];
  watches: Watch[];
};

export async function getSettingsPageData(): Promise<SettingsPageData> {
  const viewer = await requireViewer();
  const repositories = getRepositories();
  const [families, babies, recordCounts, albumPhotoCounts, watches] =
    await Promise.all([
      repositories.families.list(viewer.id),
      repositories.babies.list(viewer.id),
      repositories.records.countByBaby(viewer.id),
      repositories.albumPhotos.countByBaby(viewer.id),
      repositories.watches.list(viewer.id)
    ]);
  return {
    today: toDateKey(Date.now()),
    viewer,
    watches,
    families: await Promise.all(
      families.map(async (family) => ({
        ...family,
        members: await repositories.families.listMembers(viewer.id, family.id),
        babies: babies
          .filter((baby) => baby.familyId === family.id)
          .map((baby) => ({
            ...baby,
            recordCount: recordCounts.get(baby.id) ?? 0,
            albumPhotoCount: albumPhotoCounts.get(baby.id) ?? 0
          }))
      }))
    )
  };
}
