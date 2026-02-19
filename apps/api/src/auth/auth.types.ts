export type SocialProviderInput = "google" | "naver" | "kakao";

export type SocialExchangeBody = {
  provider: SocialProviderInput;
  providerUserId: string;
  email?: string;
  name?: string;
  profileImage?: string;
};

export type RefreshBody = {
  refreshToken: string;
};

export type LogoutBody = {
  refreshToken?: string;
};

