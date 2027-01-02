import { getRepositories } from "./database-client";
import type { Family, Invite } from "./family-types";
import type { Viewer } from "./user-types";
import { getViewer } from "./viewer";

export type InvitePageData = {
  /** 기간이 지났거나 이미 쓴 링크면 null */
  invite: Invite | null;
  viewer: Viewer | null;
  /** 이 링크로 더 할 일이 없는 가족이면 true. 저장해 둔 초대 주소로 앱을 여는 사람이 있다. */
  hasJoined: boolean;
};

export async function getInvitePageData(
  token: string
): Promise<InvitePageData> {
  const { families } = getRepositories();
  const [invite, viewer] = await Promise.all([
    families.findInvite(token, Date.now()),
    getViewer()
  ]);
  const joined = viewer ? await families.list(viewer.id) : [];
  return { invite, viewer, hasJoined: hasNothingToAccept(invite, joined) };
}

/** 쓸 수 없는 링크는 어느 가족의 것인지 알 수 없어서, 들어간 가족이 하나라도 있으면 된 것으로 본다. */
function hasNothingToAccept(invite: Invite | null, joined: Family[]): boolean {
  if (invite === null) return joined.length > 0;
  return (
    invite.kind === "member" && joined.some(({ id }) => id === invite.familyId)
  );
}
