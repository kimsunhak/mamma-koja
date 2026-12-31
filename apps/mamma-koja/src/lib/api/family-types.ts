export type Role = "admin" | "member";

export type Family = {
  id: string;
  name: string;
  /** 보고 있는 사람의 권한 */
  role: Role;
};

export type Member = {
  userId: number;
  nickname: string;
  role: Role;
  /** 이 가족에서 누구인지. 쓰지 않았으면 비어 있다. */
  description: string;
};

export type Invite =
  { kind: "family" } | { kind: "member"; familyId: string; familyName: string };
