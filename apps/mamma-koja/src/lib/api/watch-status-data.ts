import { getRepositories } from "./database-client";
import type { WatchStatus } from "./watch-types";

/** 고른 아기가 없거나 볼 수 없게 됐으면 첫 아기를 보여준다. */
export async function getWatchStatus(
  userId: number,
  babyId: number | null
): Promise<WatchStatus> {
  const { babies: babyRepository, records } = getRepositories();
  const all = await babyRepository.list(userId);
  const babies = all.map(({ id, name }) => ({ id, name }));
  const selected = babies.find((baby) => baby.id === babyId) ?? babies[0];
  if (!selected) return { babies, selected: null };

  const [latest, ongoing] = await Promise.all([
    records.latest(userId, selected.id),
    records.listOngoing(userId, selected.id)
  ]);
  return { babies, selected: { babyId: selected.id, latest, ongoing } };
}
