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
  unknownMode?: boolean;
};

type SkinHistoryMeta = {
  skinSummary?: string | null;
  hydration?: number | null;
  sensitivity?: number | null;
  pigmentation?: number | null;
  sebum?: number | null;
  barrier?: number | null;
};

type AnalysisHistoryItem = {
  feature?: string;
  createdAt?: string;
  summary?: string | null;
  meta?: SkinHistoryMeta | null;
};

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

function toFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toNonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function formatHistoryDate(value: string | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toISOString().slice(0, 10);
}

function buildSkinHistoryContext(logs: AnalysisHistoryItem[]) {
  const skinLogs = logs
    .filter((item) => item.feature === "SKIN_INGREDIENT")
    .slice(0, 3);

  if (skinLogs.length === 0) {
    return ["- 이전 피부 분석 히스토리 없음"];
  }

  return skinLogs.map((item, index) => {
    const meta = item.meta ?? {};
    const summary = toNonEmptyString(meta.skinSummary) ?? toNonEmptyString(item.summary) ?? "요약 없음";
    const hydration = toFiniteNumber(meta.hydration);
    const sensitivity = toFiniteNumber(meta.sensitivity);
    const pigmentation = toFiniteNumber(meta.pigmentation);
    const sebum = toFiniteNumber(meta.sebum);
    const barrier = toFiniteNumber(meta.barrier);
    const scoreLine = [
      hydration !== null ? `수분 ${Math.round(hydration)}` : null,
      sensitivity !== null ? `민감 ${Math.round(sensitivity)}` : null,
      pigmentation !== null ? `색소 ${Math.round(pigmentation)}` : null,
      sebum !== null ? `유분 ${Math.round(sebum)}` : null,
      barrier !== null ? `장벽 ${Math.round(barrier)}` : null,
    ]
      .filter((value): value is string => Boolean(value))
      .join(" · ");

    return `- ${index + 1}차 (${formatHistoryDate(item.createdAt)}): ${summary}${scoreLine ? ` | ${scoreLine}` : ""}`;
  });
}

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
    const recentHistory = await fetch(
      `${API_BASE_URL}/analysis-history/${userId}/recent?limit=10`,
      {
        method: "GET",
        headers: getInternalApiHeaders(),
        cache: "no-store",
      },
    )
      .then(async (response) => {
        if (!response.ok) return [];
        const json = await response.json().catch(() => []);
        return Array.isArray(json) ? (json as AnalysisHistoryItem[]) : [];
      })
      .catch(() => []);
    const historyContextLines = buildSkinHistoryContext(recentHistory);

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
      "이전 피부 분석 히스토리(참고용):",
      ...historyContextLines,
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
      "- 이전 히스토리는 참고 정보이며, 최종 평가는 현재 업로드된 이미지 기반으로 판단",
      "- 이전 대비 변화가 확인되면 summary 또는 notes에 간단히 반영",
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

    void fetch(`${API_BASE_URL}/analysis-history`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getInternalApiHeaders(),
      },
      body: JSON.stringify({
        userId,
        feature: "SKIN_INGREDIENT",
        title: "피부 성분 분석",
        summary:
          (typeof parsed?.skinProfile?.summary === "string" && parsed.skinProfile.summary.trim()) ||
          `수분 ${parsed?.skinProfile?.hydration ?? "-"} · 민감 ${parsed?.skinProfile?.sensitivity ?? "-"}`,
        meta: {
          skinSummary:
            (typeof parsed?.skinProfile?.summary === "string" && parsed.skinProfile.summary.trim()) ||
            null,
          skinType: skinType || null,
          unknownMode: body.unknownMode ?? false,
          concerns: concerns || null,
          knownAllergies: knownAllergies || null,
          hydration: parsed?.skinProfile?.hydration ?? null,
          sensitivity: parsed?.skinProfile?.sensitivity ?? null,
          pigmentation: parsed?.skinProfile?.pigmentation ?? null,
          sebum: parsed?.skinProfile?.sebum ?? null,
          barrier: parsed?.skinProfile?.barrier ?? null,
          recommendedIngredients: Array.isArray(parsed?.recommendedIngredients)
            ? parsed.recommendedIngredients
                .map((item: { name?: string }) => item?.name?.trim())
                .filter((name: string | undefined): name is string => Boolean(name))
                .slice(0, 7)
            : [],
          avoidIngredients: Array.isArray(parsed?.avoidIngredients)
            ? parsed.avoidIngredients
                .map((item: { name?: string }) => item?.name?.trim())
                .filter((name: string | undefined): name is string => Boolean(name))
                .slice(0, 6)
            : [],
        },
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
