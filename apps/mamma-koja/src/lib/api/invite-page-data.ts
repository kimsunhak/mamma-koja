import { getRepositories } from "./database-client";
import type { Invite } from "./family-types";
import type { Viewer } from "./user-types";
import { getViewer } from "./viewer";

export type InvitePageData = {
  /** 기간이 지났거나 이미 쓴 링크면 null */
  invite: Invite | null;
  viewer: Viewer | null;
};

export async function getInvitePageData(
  token: string
): Promise<InvitePageData> {
  const { families } = await getRepositories();
  const [invite, viewer] = await Promise.all([
    families.findInvite(token, Date.now()),
    getViewer()
  ]);
  return { invite, viewer };
}
