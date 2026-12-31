export type UserProfile = {
  kakaoId: string;
  nickname: string;
  email: string;
};

export type Viewer = {
  id: number;
  nickname: string;
  email: string;
  isAppAdmin: boolean;
};
