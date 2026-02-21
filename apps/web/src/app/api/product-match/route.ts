import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { auth } from "@/auth";
import { getInternalApiHeaders } from "@/shared/server/internal-api";
import { checkRateLimit, clientKeyFromRequest } from "@/shared/server/rate-limit";
import { parseAndValidateDataUrl } from "@/shared/server/image-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ProductMatchBody = {
  barcode?: string;
  brand?: string;
  productName?: string;
  productImage?: string;
};
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "화장품 매칭 분석은 로그인 후 이용할 수 있습니다." },
      { status: 401 },
    );
  }

  const limit = checkRateLimit(clientKeyFromRequest(request, userId), {
    limit: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
      { status: 429 },
    );
  }

  const profileResponse = await fetch(`${API_BASE_URL}/skin-profile/${userId}`, {
    method: "GET",
    headers: getInternalApiHeaders(),
    cache: "no-store",
  });
  const profilePayload = await profileResponse.json().catch(() => null);

  if (!profileResponse.ok) {
    return NextResponse.json(
      {
        error:
          profilePayload?.message ??
          profilePayload?.error ??
          "저장된 피부 분석 데이터가 없습니다. 먼저 피부 성분 분석을 진행해주세요.",
      },
      { status: 404 },
    );
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "서버에 GEMINI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  try {
    const body = (await request.json()) as ProductMatchBody;
    const barcode = (body.barcode ?? "").trim();
    const brand = (body.brand ?? "").trim();
    const productName = (body.productName ?? "").trim();
    const productImageRaw = (body.productImage ?? "").trim();

    if (!barcode && !(brand && productName) && !productImageRaw) {
      return NextResponse.json(
        { error: "바코드, 브랜드+제품명, 제품 사진 중 하나를 입력해주세요." },
        { status: 400 },
      );
    }

    const productImage = productImageRaw
      ? parseAndValidateDataUrl(productImageRaw, { maxBytes: MAX_IMAGE_BYTES })
      : null;
    if (productImageRaw && !productImage) {
      return NextResponse.json(
        { error: "제품 사진은 jpeg/png/webp 형식만 지원합니다." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";

    const prompt = [
      "당신은 화장품 성분 매칭 어시스턴트입니다.",
      "아래 사용자 피부 분석 데이터를 기준으로 제품 적합도를 점수화하세요.",
      "점수는 0~100 정수로 계산하고, 근거는 성분 관점에서 설명하세요.",
      "",
      `사용자 피부 분석 데이터(JSON): ${JSON.stringify(profilePayload?.payload ?? profilePayload)}`,
      `제품 입력: 바코드=${barcode || "없음"}, 브랜드=${brand || "없음"}, 제품명=${productName || "없음"}`,
      `제품 이미지 제공 여부: ${productImage ? "있음" : "없음"}`,
      "",
      "제품 이미지가 제공되면 라벨/패키지의 텍스트를 최대한 읽어 브랜드/제품명을 추정하고 매칭에 반영하세요.",
      "가능하면 제품의 공개된 일반 성분 특성을 추정해 설명하되, 불확실한 내용은 '추정'이라고 명시하세요.",
      "과장/확정적 의료표현은 피하고, 민감 피부 관점 주의점을 반드시 포함하세요.",
      "",
      "반드시 JSON만 출력:",
      "- matchScore: number(0~100)",
      "- verdict: string (한 줄 요약)",
      "- goodPoints: string[] (3~5개)",
      "- cautionPoints: string[] (2~5개)",
      "- usageAdvice: string[] (2~5개)",
      "- ingredientHighlights: string[] (2~6개)",
      "- disclaimer: string",
    ].join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            ...(productImage
              ? [
                  {
                    inlineData: {
                      mimeType: productImage.mimeType,
                      data: productImage.data,
                    },
                  },
                ]
              : []),
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: "object",
          properties: {
            matchScore: { type: "number" },
            verdict: { type: "string" },
            goodPoints: { type: "array", items: { type: "string" } },
            cautionPoints: { type: "array", items: { type: "string" } },
            usageAdvice: { type: "array", items: { type: "string" } },
            ingredientHighlights: { type: "array", items: { type: "string" } },
            disclaimer: { type: "string" },
          },
          required: [
            "matchScore",
            "verdict",
            "goodPoints",
            "cautionPoints",
            "usageAdvice",
            "ingredientHighlights",
            "disclaimer",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as {
      matchScore?: number;
    };
    if (typeof parsed.matchScore === "number") {
      parsed.matchScore = Math.max(0, Math.min(100, Math.round(parsed.matchScore)));
    }

    void fetch(`${API_BASE_URL}/analysis-history`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getInternalApiHeaders(),
      },
      body: JSON.stringify({
        userId,
        feature: "PRODUCT_MATCH",
        title: "제품 매칭 점수",
        summary:
          typeof parsed.matchScore === "number"
            ? `매칭 점수 ${parsed.matchScore}점`
            : "매칭 분석 완료",
        meta: {
          barcode: barcode || null,
          brand: brand || null,
          productName: productName || null,
          imageInput: Boolean(productImage),
        },
      }),
      cache: "no-store",
    }).catch(() => null);

    return NextResponse.json({ result: parsed });
  } catch (error) {
    if (error instanceof Error && error.message.includes("이미지 용량 제한")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[product-match] failed", error);
    return NextResponse.json(
      {
        error: "화장품 매칭 분석 중 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
