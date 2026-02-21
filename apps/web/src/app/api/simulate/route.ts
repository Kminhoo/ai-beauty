import { NextResponse } from "next/server";
import { ApiError, fal } from "@fal-ai/client";
import { auth } from "@/auth";
import { parseAndValidateDataUrl } from "@/shared/server/image-guard";
import { getInternalApiHeaders } from "@/shared/server/internal-api";
import { checkRateLimit, clientKeyFromRequest } from "@/shared/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE_PROMPT = "Natural beauty procedure, highly realistic, 8k, professional skin texture";

const PROCEDURE_IDS = [
  "botox",
  "filler",
  "lifting",
  "skin",
  "under_eye_filler",
  "lip_plump",
  "nose_bridge_filler",
  "double_eyelid",
  "rhinoplasty",
  "jaw_contouring",
  "chin_augmentation",
  "lip_lift",
] as const;

type ProcedureId = (typeof PROCEDURE_IDS)[number];

const PROCEDURE_PROMPT: Record<ProcedureId, string> = {
  botox: "subtle forehead and glabella smoothing, natural expression retained",
  filler: "balanced cheek and lip volume enhancement, no overfilled look",
  lifting: "gentle lifting effect along jawline and mid-face, youthful contour",
  skin: "improved skin clarity and glow, refined pores and texture consistency",
  under_eye_filler: "under-eye hollow improvement and smooth tear-trough transition, refreshed look",
  lip_plump: "natural lip volume enhancement with clean lip border and symmetry",
  nose_bridge_filler: "refined nose bridge line and subtle profile balance without over-sharpening",
  double_eyelid: "natural double-eyelid crease effect and clearer eye contour with realistic skin folds",
  rhinoplasty: "refined nasal bridge and tip shape, balanced and natural facial harmony",
  jaw_contouring: "slightly slimmer jaw contour and smoother lower-face line while preserving identity",
  chin_augmentation: "gentle chin projection and lower-face proportion balancing, natural profile",
  lip_lift: "shortened philtrum impression with subtle upper-lip show, realistic and natural result",
};

const PROCEDURE_REGION_PROMPT: Record<ProcedureId, string> = {
  botox: "focus on forehead and glabella lines only",
  filler: "focus on cheek and lip volume transition only",
  lifting: "focus on lower-face contour tightening and jawline definition",
  skin: "focus on global skin texture and tone consistency",
  under_eye_filler: "focus on tear trough and under-eye transition only",
  lip_plump: "focus on upper and lower lip fullness and border definition",
  nose_bridge_filler: "focus on nasal bridge continuity and tip balance only",
  double_eyelid: "focus on upper eyelid crease and eye opening shape",
  rhinoplasty: "focus on bridge-tip harmony and frontal symmetry",
  jaw_contouring: "focus on mandibular line slimming and smoother jaw angle",
  chin_augmentation: "focus on chin projection, chin length balance, and lower-third facial harmony",
  lip_lift: "focus on philtrum shortening impression and upper lip show",
};

const NEGATIVE_PROMPT =
  "plastic face, mannequin, wax skin, deformed face, distorted anatomy, blurry, low quality, overprocessed skin";

type MaskPoint = {
  key: string;
  nx: number;
  ny: number;
};

type SimulateRequestBody = {
  imageBase64?: string;
  maskBase64?: string;
  selectedProcedure?: string;
  intensity?: number;
  maskPoints?: MaskPoint[];
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

function buildPrompt(procedure: ProcedureId, intensity: number, maskPoints: MaskPoint[]): string {
  const procedureText = PROCEDURE_PROMPT[procedure];
  const regionText = PROCEDURE_REGION_PROMPT[procedure];
  const strengthText =
    intensity >= 75
      ? "visible and clearly noticeable but still natural result"
      : intensity >= 45
        ? "balanced moderate but recognizable result"
        : "subtle but still perceivable result";

  const pointsText = maskPoints
    .map((point) => `${point.key}(${point.nx.toFixed(3)},${point.ny.toFixed(3)})`)
    .join(", ");

  return [
    BASE_PROMPT,
    procedureText,
    regionText,
    strengthText,
    "preserve face identity, keep hairstyle/background/clothes unchanged",
    "strictly edit only the masked facial region, do not alter unmasked regions",
    `procedure intensity: ${intensity}/100`,
    `target landmarks: ${pointsText}`,
  ].join(", ");
}

function mapIntensityToStrength(intensity: number): number {
  return Number((0.45 + (intensity / 100) * 0.33).toFixed(2));
}

function mapIntensityToGuidance(intensity: number): number {
  return Number((5.5 + (intensity / 100) * 1.4).toFixed(2));
}

function mapIntensityToSteps(intensity: number): number {
  return Math.round(28 + (intensity / 100) * 12);
}

function base64ToBlob(mimeType: string, base64: string): Blob {
  const bytes = Buffer.from(base64, "base64");
  return new Blob([bytes], { type: mimeType });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user) {
    return NextResponse.json(
      { error: "AI 이미지 생성은 로그인 후 이용할 수 있습니다." },
      { status: 401 },
    );
  }

  if (!process.env.FAL_KEY) {
    return NextResponse.json(
      { error: "서버에 FAL_KEY가 설정되지 않았습니다. .env.local에 FAL_KEY를 추가해주세요." },
      { status: 500 }
    );
  }

  const limit = checkRateLimit(clientKeyFromRequest(request, userId), {
    limit: 8,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
      { status: 429 },
    );
  }

  try {
    const body = (await request.json()) as SimulateRequestBody;
    const imageBase64 = body.imageBase64 ?? "";
    const maskBase64 = body.maskBase64 ?? "";
    const selectedProcedureRaw = body.selectedProcedure;
    const intensity = Math.max(0, Math.min(100, Number(body.intensity ?? 50)));
    const maskPoints = Array.isArray(body.maskPoints) ? body.maskPoints : [];

    if (typeof selectedProcedureRaw !== "string") {
      return NextResponse.json(
        { error: "시술/성형 항목은 정확히 1개만 선택해야 합니다." },
        { status: 400 },
      );
    }

    if (!PROCEDURE_IDS.includes(selectedProcedureRaw as ProcedureId)) {
      return NextResponse.json(
        { error: "유효하지 않은 시술/성형 항목입니다." },
        { status: 400 },
      );
    }

    const selectedProcedure = selectedProcedureRaw as ProcedureId;

    if (!imageBase64 || !maskBase64) {
      return NextResponse.json({ error: "원본 이미지와 마스크 이미지가 필요합니다." }, { status: 400 });
    }

    if (maskPoints.length === 0) {
      return NextResponse.json({ error: "시술 마스크 좌표가 비어 있습니다." }, { status: 400 });
    }

    fal.config({
      credentials: process.env.FAL_KEY,
    });

    const sourceImage = parseAndValidateDataUrl(imageBase64, {
      maxBytes: MAX_IMAGE_BYTES,
    });
    const sourceMask = parseAndValidateDataUrl(maskBase64, {
      maxBytes: MAX_IMAGE_BYTES,
    });
    if (!sourceImage || !sourceMask) {
      return NextResponse.json(
        { error: "지원하지 않는 이미지 형식입니다. jpeg/png/webp만 허용됩니다." },
        { status: 400 },
      );
    }

    const prompt = buildPrompt(selectedProcedure, intensity, maskPoints);
    const strength = mapIntensityToStrength(intensity);
    const guidanceScale = mapIntensityToGuidance(intensity);
    const inferenceSteps = mapIntensityToSteps(intensity);

    const result = await fal.subscribe("fal-ai/fast-sdxl/inpainting", {
      input: {
        image_url: base64ToBlob(sourceImage.mimeType, sourceImage.data),
        mask_url: base64ToBlob(sourceMask.mimeType, sourceMask.data),
        prompt,
        negative_prompt: NEGATIVE_PROMPT,
        num_images: 1,
        num_inference_steps: inferenceSteps,
        guidance_scale: guidanceScale,
        strength,
        format: "png",
        enable_safety_checker: true,
      },
    });

    const imageUrl = result.data.images?.[0]?.url;
    if (!imageUrl) {
      return NextResponse.json({ error: "이미지 생성 결과를 받지 못했습니다." }, { status: 502 });
    }

    if (userId) {
      void fetch(`${API_BASE_URL}/analysis-history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getInternalApiHeaders(),
        },
        body: JSON.stringify({
          userId,
          feature: "SIMULATE",
          title: `${selectedProcedure} 시뮬레이션`,
          summary: `강도 ${intensity}/100 · 마스크 포인트 ${maskPoints.length}개`,
          meta: {
            selectedProcedure,
            intensity,
            maskPointCount: maskPoints.length,
          },
        }),
        cache: "no-store",
      }).catch(() => null);
    }

    return NextResponse.json({
      imageUrl,
      prompt,
      params: {
        intensity,
        strength,
        guidanceScale,
        inferenceSteps,
        maskPointCount: maskPoints.length,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("이미지 용량 제한")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof ApiError) {
      if (error.status === 403) {
        return NextResponse.json(
          {
            error:
              "FAL API 권한이 없습니다(403 Forbidden). FAL_KEY 유효성/권한, 그리고 모델 접근 권한(fal-ai/fast-sdxl/inpainting)을 확인해주세요.",
            code: "FAL_FORBIDDEN",
            status: error.status,
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          error: "이미지 생성 요청이 실패했습니다. 잠시 후 다시 시도해주세요.",
          code: "FAL_API_ERROR",
        },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 }
      );
    }

    console.error("[simulate] failed", error);
    return NextResponse.json(
      {
        error: "시뮬레이션 생성 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}
