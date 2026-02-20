import type { Metadata } from "next";
import { LandingHeader } from "@/widgets/landing/ui/LandingHeader";
import { ProductMatchPage } from "@/widgets/product/ui/ProductMatchPage";
import { buildPageMetadata } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "화장품 매칭 점수",
  description:
    "피부 분석 결과 기반으로 바코드 또는 제품명 입력 시 화장품 매칭 점수와 사용 주의사항을 제공합니다.",
  path: "/product-match",
});

export default function ProductMatchRoute() {
  return (
    <>
      <LandingHeader />
      <ProductMatchPage />
    </>
  );
}
