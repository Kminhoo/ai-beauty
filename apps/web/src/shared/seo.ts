import type { Metadata } from "next";

const PROD_URL = "https://ai-beauty.vercel.app";

export const siteConfig = {
  name: "AuraLab",
  title: "AuraLab | AI 성형·시술 시뮬레이션",
  description:
    "얼굴 사진 업로드 후 원하는 시술/성형 항목을 선택해 AI 시뮬레이션 결과를 확인하는 AuraLab 서비스입니다.",
  locale: "ko_KR",
  type: "website",
  keywords: [
    "AI 성형 시뮬레이션",
    "AI 시술 시뮬레이터",
    "뷰티테크",
    "가상 성형",
    "보톡스 시뮬레이션",
    "필러 시뮬레이션",
    "AuraLab",
  ],
} as const;

export function getBaseUrl() {
  const fromEnv =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXTAUTH_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL;

  if (!fromEnv) return PROD_URL;
  if (fromEnv.startsWith("http://") || fromEnv.startsWith("https://")) {
    return fromEnv;
  }
  return `https://${fromEnv}`;
}

export function absoluteUrl(path = "/") {
  const base = getBaseUrl().replace(/\/$/, "");
  return `${base}${path}`;
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  keywords?: string[];
}): Metadata {
  const canonical = absoluteUrl(input.path);
  const noIndex = input.noIndex ?? false;

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords ?? [...siteConfig.keywords],
    alternates: {
      canonical,
    },
    robots: noIndex
      ? { index: false, follow: false, nocache: true }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      title: input.title,
      description: input.description,
      url: canonical,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
    },
  };
}
