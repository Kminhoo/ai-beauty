import type { Metadata } from "next";
import { LandingPage } from "@/widgets/landing/ui/LandingPage";
import { absoluteUrl, buildPageMetadata, siteConfig } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "AI 뷰티 분석 플랫폼",
  description:
    "AI 성형 시뮬레이션, 회복 체크, 피부 성분 처방, 제품 매칭 점수를 한 곳에서 제공합니다.",
  path: "/",
});

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: absoluteUrl("/"),
    inLanguage: "ko-KR",
    description: siteConfig.description,
    potentialAction: {
      "@type": "SearchAction",
      target: absoluteUrl("/services"),
      "query-input": "required name=procedure",
    },
  };

  return (
    <>
      <LandingPage />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
