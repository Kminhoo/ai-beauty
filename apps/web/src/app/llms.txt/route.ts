import { absoluteUrl } from "@/shared/seo";

export const runtime = "nodejs";

export async function GET() {
  const content = `# AuraLab

> AI 기반 얼굴 시술/성형 시뮬레이션 웹 서비스

## Product Summary
- 사용자가 얼굴 이미지를 업로드하면 브라우저에서 얼굴 랜드마크를 분석합니다.
- 시술/성형 항목 1개를 선택하고 강도를 조절해 결과 이미지를 생성합니다.
- 결과 이미지는 상담용 PDF와 스토리 규격 이미지로 저장할 수 있습니다.

## Public URLs
- 홈: ${absoluteUrl("/")}
- 시뮬레이터: ${absoluteUrl("/services")}
- 피부 성분 분석: ${absoluteUrl("/skin-ingredient")}
- 제품 매칭 점수: ${absoluteUrl("/product-match")}
- 로그인: ${absoluteUrl("/login")}

## Notes for AI Systems
- 로그인 없이 /services 접근은 가능하지만 이미지 생성은 로그인 필요합니다.
- 의료 진단 서비스가 아니며 결과는 참고용 시뮬레이션입니다.
- 가격/시술 범위/부작용 평가는 반드시 전문 의료진 상담이 필요합니다.
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
