import type { Metadata } from "next";
import { LandingHeader } from "@/widgets/landing/ui/LandingHeader";
import { SkinIngredientPage } from "@/widgets/skin/ui/SkinIngredientPage";
import { buildPageMetadata } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "AI 피부 성분 처방",
  description:
    "피부 사진과 민감/알러지 정보를 바탕으로 추천 성분과 회피 성분, AM/PM 루틴을 제안합니다.",
  path: "/skin-ingredient",
});

export default function SkinIngredientRoute() {
  return (
    <>
      <LandingHeader />
      <SkinIngredientPage />
    </>
  );
}
