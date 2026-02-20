import type { Metadata } from "next";
import { LandingHeader } from "@/widgets/landing/ui/LandingHeader";
import { RecoveryCheckPage } from "@/widgets/recovery/ui/RecoveryCheckPage";
import { buildPageMetadata } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "시술 후 회복 체크",
  description:
    "시술/성형 후 증상(붓기, 멍, 통증 등)을 입력해 AI 기반 위험도 분류와 대응 가이드를 확인하세요.",
  path: "/recovery-check",
});

export default function RecoveryCheckRoute() {
  return (
    <>
      <LandingHeader />
      <RecoveryCheckPage />
    </>
  );
}
