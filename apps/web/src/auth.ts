import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Naver from "next-auth/providers/naver";
import Kakao from "next-auth/providers/kakao";
import { getInternalApiHeaders } from "@/shared/server/internal-api";

type ProviderId = "google" | "naver" | "kakao";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

function readStringByPath(
  source: Record<string, unknown> | undefined,
  path: string,
): string | undefined {
  if (!source) return undefined;
  const value = path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, source);

  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function extractProfileImage(profile?: Record<string, unknown>) {
  return (
    readStringByPath(profile, "picture") ??
    readStringByPath(profile, "avatar_url") ??
    readStringByPath(profile, "profile_image") ??
    readStringByPath(profile, "profile_image_url") ??
    readStringByPath(profile, "response.profile_image") ??
    readStringByPath(profile, "kakao_account.profile.profile_image_url") ??
    readStringByPath(profile, "kakao_account.profile.thumbnail_image_url")
  );
}

function extractDisplayName(profile?: Record<string, unknown>) {
  return (
    readStringByPath(profile, "name") ??
    readStringByPath(profile, "response.name") ??
    readStringByPath(profile, "response.nickname") ??
    readStringByPath(profile, "properties.nickname") ??
    readStringByPath(profile, "kakao_account.profile.nickname")
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Naver({
      clientId: process.env.NAVER_CLIENT_ID ?? "",
      clientSecret: process.env.NAVER_CLIENT_SECRET ?? "",
    }),
    Kakao({
      clientId: process.env.KAKAO_CLIENT_ID ?? "",
      clientSecret: process.env.KAKAO_CLIENT_SECRET ?? "",
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.provider) {
        const provider = account.provider as ProviderId;
        const providerUserId = String(
          account.providerAccountId ??
            (profile as Record<string, unknown> | undefined)?.sub ??
            (profile as Record<string, unknown> | undefined)?.id ??
            "",
        );

        if (!providerUserId) {
          throw new Error("소셜 provider 사용자 식별자를 가져오지 못했습니다.");
        }

        const email =
          typeof (profile as Record<string, unknown> | undefined)?.email ===
          "string"
            ? ((profile as Record<string, unknown>).email as string)
            : undefined;
        const profileRecord = profile as Record<string, unknown> | undefined;
        const name = extractDisplayName(profileRecord);
        const profileImage = extractProfileImage(profileRecord);

        const response = await fetch(`${API_BASE_URL}/auth/social/exchange`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getInternalApiHeaders(),
          },
          body: JSON.stringify({
            provider,
            providerUserId,
            email,
            name,
            profileImage,
          }),
          cache: "no-store",
        });

        if (!response.ok) {
          const errorPayload = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(
            errorPayload?.error ??
              `소셜 로그인 교환 실패 (${response.status})`,
          );
        }

        const payload = (await response.json()) as {
          user: {
            id: string;
            email?: string | null;
            name?: string | null;
            profileImage?: string | null;
          };
          accessToken: string;
          refreshToken: string;
          accessTokenExpiresIn: string;
          refreshTokenExpiresIn: string;
        };

        token.user = payload.user;
        token.accessToken = payload.accessToken;
        token.refreshToken = payload.refreshToken;
        token.accessTokenExpiresIn = payload.accessTokenExpiresIn;
        token.refreshTokenExpiresIn = payload.refreshTokenExpiresIn;
      }

      return token;
    },
    async session({ session, token }) {
      if (token.user) {
        session.user = session.user ?? {};
        session.user.id = token.user.id;
        if (token.user.email) session.user.email = token.user.email;
        if (token.user.name) session.user.name = token.user.name;
        if (token.user.profileImage) {
          session.user.image = token.user.profileImage;
          session.user.profileImage = token.user.profileImage;
        }
      }
      session.accessToken = token.accessToken as string | undefined;
      session.refreshToken = token.refreshToken as string | undefined;
      session.accessTokenExpiresIn = token.accessTokenExpiresIn as
        | string
        | undefined;
      session.refreshTokenExpiresIn = token.refreshTokenExpiresIn as
        | string
        | undefined;
      return session;
    },
  },
});
