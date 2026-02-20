import type { Metadata } from "next";
import { ServicesSimulator } from "@/widgets/services/ui/ServicesSimulator";
import { LandingHeader } from "@/widgets/landing/ui/LandingHeader";
import { absoluteUrl, buildPageMetadata } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "AI 성형 시뮬레이션",
  description:
    "얼굴 이미지 업로드, 랜드마크 분석, 시술 강도 조절, AI 결과 생성 및 다운로드를 한 페이지에서 진행하세요.",
  path: "/services",
});

export default function ServicesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AuraLab AI Beauty Simulator",
    applicationCategory: "BeautyApplication",
    operatingSystem: "Web",
    url: absoluteUrl("/services"),
    inLanguage: "ko-KR",
    featureList: [
      "얼굴 랜드마크 분석",
      "시술/성형 항목 선택",
      "강도 조절 기반 AI 이미지 생성",
      "상담용 PDF 저장",
    ],
  };

  return (
    <>
      <LandingHeader />
      <ServicesSimulator />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
