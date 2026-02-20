import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { auth } from "@/auth";
import { getInternalApiHeaders } from "@/shared/server/internal-api";
import { parseAndValidateDataUrl } from "@/shared/server/image-guard";
import { checkRateLimit, clientKeyFromRequest } from "@/shared/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SkinIngredientBody = {
  images?: string[];
  skinType?: string;
  sensitivity?: number;
  knownAllergies?: string;
  skinConditions?: string;
  avoidIngredients?: string;
  concerns?: string;
};

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "피부 분석은 로그인 후 이용할 수 있습니다." },
      { status: 401 },
    );
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "서버에 GEMINI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  const limit = checkRateLimit(clientKeyFromRequest(request, userId), {
    limit: 15,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
      { status: 429 },
    );
  }

  try {
    const body = (await request.json()) as SkinIngredientBody;
    const images = Array.isArray(body.images) ? body.images.filter(Boolean) : [];
    const skinType = (body.skinType ?? "").trim();
    const sensitivity = Math.max(0, Math.min(10, Number(body.sensitivity ?? 3)));
    const knownAllergies = (body.knownAllergies ?? "").trim();
    const skinConditions = (body.skinConditions ?? "").trim();
    const avoidIngredients = (body.avoidIngredients ?? "").trim();
    const concerns = (body.concerns ?? "").trim();

    if (images.length === 0) {
      return NextResponse.json({ error: "피부 사진은 최소 1장이 필요합니다." }, { status: 400 });
    }

    const imageParts = images
      .slice(0, 3)
      .map((image) => parseAndValidateDataUrl(image, { maxBytes: MAX_IMAGE_BYTES }))
      .filter((p): p is { mimeType: string; data: string } => Boolean(p))
      .map((img) => ({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      }));

    if (imageParts.length === 0) {
      return NextResponse.json(
        { error: "유효한 이미지 포맷(data URL)을 찾지 못했습니다." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";

    const prompt = [
      "당신은 피부 상태 분석을 돕는 코스메틱 AI 어시스턴트입니다.",
      "중요: 의료 진단/처방 확정은 하지 말고, 화장품 성분 가이드 중심으로 답하세요.",
      "",
      "입력:",
      `- 피부타입: ${skinType || "미입력"}`,
      `- 민감도(0~10): ${sensitivity}`,
      `- 알려진 알러지: ${knownAllergies || "없음"}`,
      `- 현재 피부상태/질환 메모: ${skinConditions || "없음"}`,
      `- 피하고 싶은 성분: ${avoidIngredients || "없음"}`,
      `- 고민 부위/증상: ${concerns || "없음"}`,
      "",
      "출력은 반드시 JSON만 사용하세요.",
      "필드:",
      "- skinProfile: hydration(0~100), sensitivity(0~100), pigmentation(0~100), sebum(0~100), barrier(0~100), summary",
      "- recommendedIngredients: [{name, reason, usageHint, caution}] 4~7개",
      "- avoidIngredients: [{name, reason}] 3~6개 (알러지/민감도 반영 필수)",
      "- routine: {am: string[], pm: string[]}",
      "- notes: string[]",
      "- disclaimer: 의료 진단 대체 불가 문구",
      "",
      "안전 규칙:",
      "- 알러지/과민 이력이 있으면 해당 성분군은 반드시 avoidIngredients에 포함",
      "- 자극 가능 성분은 사용 빈도/농도 주의문구를 반드시 명시",
      "- 급성 염증/상처 의심이면 피부과 진료 권고를 notes에 포함",
    ].join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, ...imageParts],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: "object",
          properties: {
            skinProfile: {
              type: "object",
              properties: {
                hydration: { type: "number" },
                sensitivity: { type: "number" },
                pigmentation: { type: "number" },
                sebum: { type: "number" },
                barrier: { type: "number" },
                summary: { type: "string" },
              },
              required: [
                "hydration",
                "sensitivity",
                "pigmentation",
                "sebum",
                "barrier",
                "summary",
              ],
            },
            recommendedIngredients: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  reason: { type: "string" },
                  usageHint: { type: "string" },
                  caution: { type: "string" },
                },
                required: ["name", "reason", "usageHint", "caution"],
              },
            },
            avoidIngredients: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  reason: { type: "string" },
                },
                required: ["name", "reason"],
              },
            },
            routine: {
              type: "object",
              properties: {
                am: { type: "array", items: { type: "string" } },
                pm: { type: "array", items: { type: "string" } },
              },
              required: ["am", "pm"],
            },
            notes: { type: "array", items: { type: "string" } },
            disclaimer: { type: "string" },
          },
          required: [
            "skinProfile",
            "recommendedIngredients",
            "avoidIngredients",
            "routine",
            "notes",
            "disclaimer",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}");

    await fetch(`${API_BASE_URL}/skin-profile/upsert`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getInternalApiHeaders(),
      },
      body: JSON.stringify({
        userId,
        payload: parsed,
      }),
      cache: "no-store",
    }).catch(() => null);

    return NextResponse.json({ result: parsed });
  } catch (error) {
    if (error instanceof Error && error.message.includes("이미지 용량 제한")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("[skin-ingredient] failed", error);
    return NextResponse.json(
      {
        error: "피부 분석 중 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
