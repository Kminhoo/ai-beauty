import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { auth } from "@/auth";
import { parseAndValidateDataUrl } from "@/shared/server/image-guard";
import { getInternalApiHeaders } from "@/shared/server/internal-api";
import { checkRateLimit, clientKeyFromRequest } from "@/shared/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RecoveryCheckBody = {
  images?: string[];
  procedureType?: string;
  elapsedTimeText?: string;
  painScore?: number;
  symptoms?: string[];
  notes?: string;
};

type RecoveryResult = {
  riskLevel: "reassuring" | "caution" | "urgent";
  summary: string;
  reasons: string[];
  nextActions: string[];
  redFlags: string[];
  recommendedWindow: string;
  disclaimer: string;
};

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user) {
    return NextResponse.json(
      { error: "회복 체크 AI 분석은 로그인 후 이용할 수 있습니다." },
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
    const body = (await request.json()) as RecoveryCheckBody;
    const images = Array.isArray(body.images) ? body.images.filter(Boolean) : [];
    const procedureType = (body.procedureType ?? "").trim();
    const elapsedTimeText = (body.elapsedTimeText ?? "").trim();
    const painScore = Number(body.painScore ?? 0);
    const symptoms = Array.isArray(body.symptoms) ? body.symptoms.filter(Boolean) : [];
    const notes = (body.notes ?? "").trim();

    if (!procedureType || !elapsedTimeText || images.length === 0) {
      return NextResponse.json(
        { error: "사진, 시술/성형 종류, 경과 시간은 필수입니다." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";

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

    const prompt = [
      "당신은 성형/시술 후 회복 경과를 분류하는 의료 보조 AI입니다.",
      "중요: 의료 진단을 확정하지 말고, 위험도 트리아지(reassuring/caution/urgent)로만 답하세요.",
      "입력:",
      `- 시술/성형 종류: ${procedureType}`,
      `- 경과 시간: ${elapsedTimeText}`,
      `- 주관적 통증(0~10): ${Math.max(0, Math.min(10, painScore))}`,
      `- 체크 증상: ${symptoms.length > 0 ? symptoms.join(", ") : "없음"}`,
      `- 사용자 메모: ${notes || "없음"}`,
      "",
      "반드시 JSON만 출력하세요.",
      "필드:",
      "- riskLevel: reassuring | caution | urgent",
      "- summary: 한 문단 요약",
      "- reasons: 판단 근거 3~5개",
      "- nextActions: 지금 해야 할 행동 3~5개",
      "- redFlags: 즉시 병원 연락/응급실 고려가 필요한 신호 목록",
      "- recommendedWindow: 재평가 권장 시간 (예: 6~12시간 내 재평가)",
      "- disclaimer: '의료 진단 대체 불가' 의미를 포함한 문구",
      "",
      "안전 규칙:",
      "- 고열, 급격한 붓기 증가, 악화되는 비대칭, 고름/악취 분비물, 참기 어려운 통증, 호흡/시야 문제가 보이면 urgent 우선.",
      "- 불확실하면 caution 이상으로 보수적으로 분류.",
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
            riskLevel: {
              type: "string",
              enum: ["reassuring", "caution", "urgent"],
            },
            summary: { type: "string" },
            reasons: { type: "array", items: { type: "string" } },
            nextActions: { type: "array", items: { type: "string" } },
            redFlags: { type: "array", items: { type: "string" } },
            recommendedWindow: { type: "string" },
            disclaimer: { type: "string" },
          },
          required: [
            "riskLevel",
            "summary",
            "reasons",
            "nextActions",
            "redFlags",
            "recommendedWindow",
            "disclaimer",
          ],
        },
      },
    });

    const text = response.text ?? "";
    const parsed = JSON.parse(text) as RecoveryResult;

    if (userId) {
      void fetch(`${API_BASE_URL}/analysis-history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getInternalApiHeaders(),
        },
        body: JSON.stringify({
          userId,
          feature: "RECOVERY_CHECK",
          title: `${procedureType} 회복 체크`,
          summary: `위험도 ${parsed.riskLevel} · 통증 ${Math.max(0, Math.min(10, painScore))}/10`,
          meta: {
            procedureType,
            elapsedTimeText,
            painScore: Math.max(0, Math.min(10, painScore)),
            symptomCount: symptoms.length,
            riskLevel: parsed.riskLevel,
          },
        }),
        cache: "no-store",
      }).catch(() => null);
    }

    return NextResponse.json({ result: parsed });
  } catch (error) {
    if (error instanceof Error && error.message.includes("이미지 용량 제한")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("[recovery-check] failed", error);
    return NextResponse.json(
      {
        error: "회복 상태 분석 중 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
