"use client";

import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FaceMesh, NormalizedLandmark } from "@mediapipe/face_mesh";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { buildMaskDataUrl } from "../lib/mask";
import { fileToDataUrl } from "../lib/file";
import {
  CATEGORY_POINT_KEYS,
  POINT_INDEX,
  extractProcedurePoints,
  type MaskPoint,
  type ProcedureCategoryId,
  type ProcedurePoint,
  PROCEDURE_CATEGORIES,
} from "./constants";
import { useServicesSimulatorStore } from "./store/useServicesSimulatorStore";
import type { LiteSimulationReport } from "./types";

type Connection = readonly [number, number];

type SimulateApiResponse = {
  imageUrl?: string;
  prompt?: string;
  error?: string;
  params?: {
    intensity?: number;
    strength?: number;
    guidanceScale?: number;
    inferenceSteps?: number;
    maskPointCount?: number;
  };
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getPointFromLandmarks(
  landmarks: NormalizedLandmark[] | null,
  index: number,
): ProcedurePoint | null {
  if (!landmarks || !landmarks[index]) return null;
  const p = landmarks[index];
  return { x: 0, y: 0, nx: p.x, ny: p.y };
}

function analyzeFacialSymmetry(input: {
  landmarks: NormalizedLandmark[] | null;
  procedurePoints: Record<string, ProcedurePoint>;
}) {
  const glabella =
    getPointFromLandmarks(input.landmarks, POINT_INDEX.glabella) ??
    input.procedurePoints.glabella ??
    null;
  const noseTip =
    getPointFromLandmarks(input.landmarks, POINT_INDEX.noseTip) ??
    input.procedurePoints.noseTip ??
    null;
  const chin =
    getPointFromLandmarks(input.landmarks, POINT_INDEX.chin) ??
    input.procedurePoints.chin ??
    null;

  const centerCandidates = [glabella, noseTip, chin].filter(
    (p): p is ProcedurePoint => Boolean(p),
  );
  const centerX =
    centerCandidates.length > 0
      ? centerCandidates.reduce((acc, cur) => acc + cur.nx, 0) / centerCandidates.length
      : 0.5;

  const leftCheek =
    getPointFromLandmarks(input.landmarks, POINT_INDEX.leftCheek) ??
    input.procedurePoints.leftCheek ??
    null;
  const rightCheek =
    getPointFromLandmarks(input.landmarks, POINT_INDEX.rightCheek) ??
    input.procedurePoints.rightCheek ??
    null;
  const faceWidth = leftCheek && rightCheek ? Math.abs(rightCheek.nx - leftCheek.nx) : 0.42;

  const pairs: Array<[string, ProcedurePoint | null, ProcedurePoint | null]> = [
    [
      "눈꼬리 라인",
      getPointFromLandmarks(input.landmarks, POINT_INDEX.leftEyeOuter) ??
        input.procedurePoints.leftEyeOuter ??
        null,
      getPointFromLandmarks(input.landmarks, POINT_INDEX.rightEyeOuter) ??
        input.procedurePoints.rightEyeOuter ??
        null,
    ],
    ["광대 볼륨 축", leftCheek, rightCheek],
    [
      "하악 윤곽",
      getPointFromLandmarks(input.landmarks, POINT_INDEX.leftJaw) ??
        input.procedurePoints.leftJaw ??
        null,
      getPointFromLandmarks(input.landmarks, POINT_INDEX.rightJaw) ??
        input.procedurePoints.rightJaw ??
        null,
    ],
    [
      "관자 균형",
      getPointFromLandmarks(input.landmarks, POINT_INDEX.leftTemple) ??
        input.procedurePoints.leftTemple ??
        null,
      getPointFromLandmarks(input.landmarks, POINT_INDEX.rightTemple) ??
        input.procedurePoints.rightTemple ??
        null,
    ],
  ];

  const pairErrors = pairs
    .map(([label, left, right]) => {
      if (!left || !right) return null;
      const mirroredLeftX = centerX + (centerX - left.nx);
      const xError = Math.abs(mirroredLeftX - right.nx);
      const yError = Math.abs(left.ny - right.ny) * 0.45;
      const combined = xError + yError;
      return { label, error: combined };
    })
    .filter((item): item is { label: string; error: number } => Boolean(item));

  const avgPairError =
    pairErrors.length > 0
      ? pairErrors.reduce((acc, cur) => acc + cur.error, 0) / pairErrors.length
      : 0.016;

  const centerAnchorError =
    centerCandidates.length > 0
      ? centerCandidates.reduce((acc, p) => acc + Math.abs(p.nx - centerX), 0) /
        centerCandidates.length
      : 0.01;

  const normalizedPairError = avgPairError / Math.max(faceWidth * 0.16, 0.04);
  const normalizedCenterError = centerAnchorError / 0.03;
  const scoreRaw = 100 - normalizedPairError * 78 - normalizedCenterError * 22;
  const score = Math.round(clamp(scoreRaw, 48, 98));

  const grade: "우수" | "양호" | "보통" | "주의" =
    score >= 88 ? "우수" : score >= 78 ? "양호" : score >= 68 ? "보통" : "주의";

  const noseDeviation = noseTip ? Math.abs(noseTip.nx - centerX) : 0;
  const chinDeviation = chin ? Math.abs(chin.nx - centerX) : 0;

  const findings = [
    `좌우 대응 포인트 평균 편차는 약 ${(avgPairError * 100).toFixed(2)}%이며, 얼굴 폭 대비 비대칭 지표는 ${(normalizedPairError * 100).toFixed(1)}입니다.`,
    `중앙축(미간-코끝-턱끝) 안정도는 ${(100 - normalizedCenterError * 100).toFixed(1)}점 수준으로 평가됩니다.`,
    `코끝 중심선 편차 ${(
      noseDeviation * 100
    ).toFixed(2)}%, 턱끝 중심선 편차 ${(chinDeviation * 100).toFixed(2)}%가 관찰됩니다.`,
  ];

  const overview =
    grade === "우수"
      ? "전반적인 좌우 균형이 안정적이며, 시술 시 과교정보다 미세 조정 중심 접근이 적합합니다."
      : grade === "양호"
        ? "좌우 균형은 양호한 편이며, 하안면 또는 중안면의 미세 비대칭 보정이 결과 개선에 유효할 수 있습니다."
        : grade === "보통"
          ? "일부 구간에서 비대칭 신호가 관찰되어 시술/수술 계획 시 교정 범위와 강도의 단계적 접근이 권장됩니다."
          : "비대칭 지표가 상대적으로 높아, 실제 시술 전 전문의의 정밀 계측 및 정면·측면 복합 평가가 우선되어야 합니다.";

  const recommendation =
    "본 수치는 2D 이미지 기반 추정치로 조명·촬영각의 영향을 받을 수 있습니다. 최종 계획은 3D 계측 및 대면 진단 결과를 기준으로 결정하세요.";

  return { score, grade, overview, findings, recommendation };
}

export function useServicesSimulator() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const {
    ownerUserId,
    selectedCategory,
    intensityByCategory,
    imageDataUrl,
    fileName,
    hasFace,
    procedurePoints,
    analysisError,
    generatedImageUrl,
    usedPrompt,
    latestReport,
    generateError,
    isGenerating,
    isStoryDownloading,
    setSelectedCategory,
    setIntensityByCategory,
    setUploadedImage,
    clearUploadedImage,
    setOwnerUserId,
    setHasFace,
    setProcedurePoints,
    setAnalysisError,
    setGeneratedResult,
    clearGeneratedResult,
    setGenerateError,
    setIsGenerating,
    setIsStoryDownloading,
    resetAll,
  } = useServicesSimulatorStore();
  const [isAnalyzerReady, setIsAnalyzerReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const imageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceMeshRef = useRef<FaceMesh | null>(null);
  const meshConnectionsRef = useRef<Connection[]>([]);
  const latestLandmarksRef = useRef<NormalizedLandmark[] | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const dashOffsetRef = useRef(0);
  const animationStartRef = useRef(0);
  const preserveOnUnmountRef = useRef(false);

  const redirectToLogin = useCallback(() => {
    preserveOnUnmountRef.current = true;
    router.push("/login?callbackUrl=%2Fservices");
  }, [router]);

  useEffect(() => {
    return () => {
      if (preserveOnUnmountRef.current) {
        return;
      }
      latestLandmarksRef.current = null;
      resetAll();
    };
  }, [resetAll]);

  useEffect(() => {
    const currentUserId = session?.user?.id ?? null;

    if (sessionStatus === "authenticated" && currentUserId) {
      if (ownerUserId && ownerUserId !== currentUserId) {
        latestLandmarksRef.current = null;
        clearUploadedImage();
        clearGeneratedResult();
      }
      if (ownerUserId !== currentUserId) {
        setOwnerUserId(currentUserId);
      }
      return;
    }

    if (sessionStatus === "unauthenticated" && ownerUserId) {
      latestLandmarksRef.current = null;
      clearUploadedImage();
      clearGeneratedResult();
      setOwnerUserId(null);
    }
  }, [
    sessionStatus,
    session?.user?.id,
    ownerUserId,
    clearGeneratedResult,
    clearUploadedImage,
    setOwnerUserId,
  ]);

  useEffect(() => {
    let disposed = false;

    const initFaceMesh = async () => {
      const mediapipe = await import("@mediapipe/face_mesh");
      if (disposed) return;

      const faceMesh = new mediapipe.FaceMesh({
        locateFile: (path) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${path}`,
      });

      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });

      faceMesh.onResults((results) => {
        const firstFace = results.multiFaceLandmarks?.[0] ?? null;
        latestLandmarksRef.current = firstFace;

        if (firstFace && imageRef.current) {
          setHasFace(true);
          setProcedurePoints(extractProcedurePoints(firstFace, imageRef.current.clientWidth, imageRef.current.clientHeight));
          setAnalysisError(null);
        } else {
          setHasFace(false);
          setProcedurePoints({});
          setAnalysisError("얼굴을 인식하지 못했습니다. 정면 얼굴 사진으로 다시 시도해주세요.");
        }
      });

      meshConnectionsRef.current = mediapipe.FACEMESH_TESSELATION as Connection[];
      faceMeshRef.current = faceMesh;
      setIsAnalyzerReady(true);
    };

    initFaceMesh().catch(() => {
      setAnalysisError("안면 분석 모델을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
      setIsAnalyzerReady(false);
    });

    return () => {
      disposed = true;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      const current = faceMeshRef.current;
      faceMeshRef.current = null;
      if (current) {
        void current.close();
      }
    };
  }, []);

  const analyzeImage = useCallback(async () => {
    const image = imageRef.current;
    const faceMesh = faceMeshRef.current;
    if (!image || !faceMesh || !isAnalyzerReady) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      await faceMesh.send({ image });
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? `이미지 분석 중 오류가 발생했습니다. (${error.message})`
          : "이미지 분석 중 오류가 발생했습니다. 다른 이미지로 시도해주세요.";
      setAnalysisError(message);
      setHasFace(false);
      setProcedurePoints({});
      latestLandmarksRef.current = null;
    } finally {
      setIsAnalyzing(false);
    }
  }, [isAnalyzerReady]);

  const handleImageLoad = useCallback((image: HTMLImageElement) => {
    imageRef.current = image;
  }, []);

  useEffect(() => {
    if (!imageDataUrl || !isAnalyzerReady) return;
    if (imageRef.current?.complete) {
      void analyzeImage();
    }
  }, [imageDataUrl, isAnalyzerReady, analyzeImage]);

  useEffect(() => {
    const getContainRect = (containerWidth: number, containerHeight: number, image: HTMLImageElement) => {
      const naturalWidth = image.naturalWidth || containerWidth;
      const naturalHeight = image.naturalHeight || containerHeight;
      if (containerWidth <= 0 || containerHeight <= 0 || naturalWidth <= 0 || naturalHeight <= 0) {
        return { x: 0, y: 0, width: containerWidth, height: containerHeight };
      }

      const containerRatio = containerWidth / containerHeight;
      const imageRatio = naturalWidth / naturalHeight;

      if (imageRatio > containerRatio) {
        const width = containerWidth;
        const height = width / imageRatio;
        return { x: 0, y: (containerHeight - height) / 2, width, height };
      }

      const height = containerHeight;
      const width = height * imageRatio;
      return { x: (containerWidth - width) / 2, y: 0, width, height };
    };

    const draw = () => {
      const canvas = canvasRef.current;
      const image = imageRef.current;
      const landmarks = latestLandmarksRef.current;

      if (!canvas || !image) {
        animationFrameRef.current = requestAnimationFrame(draw);
        return;
      }

      const width = image.clientWidth;
      const height = image.clientHeight;
      const dpr = window.devicePixelRatio || 1;

      if (width > 0 && height > 0) {
        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          if (landmarks) {
            const containRect = getContainRect(width, height, image);
            if (!animationStartRef.current) {
              animationStartRef.current = performance.now();
            }
            const elapsed = performance.now() - animationStartRef.current;
            const pulse = (Math.sin(elapsed * 0.0016) + 1) * 0.5;
            dashOffsetRef.current += 0.1;

            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "rgba(18, 80, 103, 0.26)";
            ctx.lineWidth = 0.55;
            ctx.setLineDash([]);
            ctx.beginPath();
            for (const [fromIndex, toIndex] of meshConnectionsRef.current) {
              const from = landmarks[fromIndex];
              const to = landmarks[toIndex];
              if (!from || !to) continue;
              ctx.moveTo(
                containRect.x + from.x * containRect.width,
                containRect.y + from.y * containRect.height,
              );
              ctx.lineTo(
                containRect.x + to.x * containRect.width,
                containRect.y + to.y * containRect.height,
              );
            }
            ctx.stroke();

            ctx.strokeStyle = `rgba(26, 126, 157, ${0.34 + pulse * 0.12})`;
            ctx.lineWidth = 1.05;
            ctx.setLineDash([5.5, 8.5]);
            ctx.lineDashOffset = -dashOffsetRef.current;
            ctx.beginPath();
            for (const [fromIndex, toIndex] of meshConnectionsRef.current) {
              const from = landmarks[fromIndex];
              const to = landmarks[toIndex];
              if (!from || !to) continue;
              ctx.moveTo(
                containRect.x + from.x * containRect.width,
                containRect.y + from.y * containRect.height,
              );
              ctx.lineTo(
                containRect.x + to.x * containRect.width,
                containRect.y + to.y * containRect.height,
              );
            }
            ctx.stroke();
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(draw);
    };

    animationFrameRef.current = requestAnimationFrame(draw);
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const selectedLabel = useMemo(() => {
    return PROCEDURE_CATEGORIES.find((item) => item.id === selectedCategory)?.name ?? "-";
  }, [selectedCategory]);

  const selectedIntensity = intensityByCategory[selectedCategory] ?? 50;
  const selectedProcedureKeys = CATEGORY_POINT_KEYS[selectedCategory] ?? [];

  const selectedMaskPoints = useMemo(() => {
    return selectedProcedureKeys
      .map((key) => {
        const point = procedurePoints[key];
        if (!point) return null;
        return { key, nx: point.nx, ny: point.ny } as MaskPoint;
      })
      .filter((point): point is MaskPoint => Boolean(point));
  }, [procedurePoints, selectedProcedureKeys]);

  const getIntensityLabel = (intensity: number) => {
    if (intensity <= 30) return "약하게(자연스러운 변화 중심)";
    if (intensity <= 60) return "중간 강도(균형 있는 변화 중심)";
    return "비교적 강조(변화 체감 중심)";
  };

  const getProcedureTargetDescription = (procedure: ProcedureCategoryId) => {
    const map: Record<ProcedureCategoryId, string> = {
      botox: "이마/미간 주름 완화",
      filler: "볼/입술 볼륨 및 윤곽 보완",
      lifting: "중안면/턱선 리프팅 인상 개선",
      skin: "피부결/톤 개선",
      under_eye_filler: "눈밑 꺼짐 완화",
      lip_plump: "입술 볼륨 보강",
      nose_bridge_filler: "콧대 라인 보완",
      double_eyelid: "쌍꺼풀 라인 및 눈매 정리",
      rhinoplasty: "코 라인/코끝 균형 개선",
      jaw_contouring: "턱선 윤곽 정리",
      chin_augmentation: "턱끝 길이/투영감 보완",
      lip_lift: "인중-입술 비율 조정",
    };
    return map[procedure];
  };

  const buildConsultationReport = (): LiteSimulationReport => {
    const intensityLabel = getIntensityLabel(selectedIntensity);
    const targetDescription = getProcedureTargetDescription(selectedCategory);
    const clinicMessage = [
      `오늘 상담에서 "${targetDescription}"을 ${intensityLabel} 방향으로 원합니다.`,
      "과한 변화보다 얼굴 전체 비율에 맞춘 자연스러운 결과를 우선하고 싶습니다.",
      "가능한 시술 범위와 예상 회복 과정, 부작용 가능성을 함께 설명 부탁드립니다.",
    ].join(" ");

    return {
      reportVersion: "consult-pdf-v1",
      generatedAt: new Date().toISOString(),
      procedure: {
        id: selectedCategory,
        label: selectedLabel,
        intensityLabel,
        targetDescription,
      },
      consultationGuide: {
        summary: `${selectedLabel} 시뮬레이션 결과 기반 상담 메모`,
        clinicMessage,
        checklist: [
          "시술 가능 범위와 기대 결과를 얼굴 비율 기준으로 설명받기",
          "권장 시술 용량/횟수 및 2차 보정 필요 여부 확인하기",
          "붓기/멍/통증 등 회복 기간과 주의사항 확인하기",
        ],
      },
      facialSymmetry: analyzeFacialSymmetry({
        landmarks: latestLandmarksRef.current,
        procedurePoints,
      }),
      disclaimer:
        "이 리포트는 의료 진단이 아닌 참고용 AI 시뮬레이션 결과입니다. 실제 시술 전 전문의 상담이 필요합니다.",
    };
  };

  const openReportWindow = (report: LiteSimulationReport, reportImageUrl: string) => {
    const popup = window.open("about:blank", "_blank", "width=960,height=1280");
    if (!popup) {
      setGenerateError("리포트 창을 열 수 없습니다. 브라우저 팝업 허용 후 다시 시도해주세요.");
      return;
    }

    const dateText = new Date(report.generatedAt).toLocaleString("ko-KR");
    const symmetry = report.facialSymmetry;
    const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>AuraLab 상담 리포트</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:#0f172a; line-height:1.45; }
      h1,h2,h3,p,ul { margin: 0; }
      .wrap { display:flex; flex-direction:column; gap:16px; }
      .card { border:1px solid #e2e8f0; border-radius:14px; padding:14px; }
      .muted { color:#475569; font-size:12px; }
      .title { font-size:24px; font-weight:700; }
      .sub { font-size:14px; color:#334155; }
      .badge { display:inline-block; font-size:12px; background:#f1f5f9; padding:4px 8px; border-radius:999px; }
      img { width:100%; border-radius:12px; border:1px solid #cbd5e1; object-fit:cover; }
      ul { padding-left:18px; display:flex; flex-direction:column; gap:8px; }
      .notice { font-size:12px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div>
        <p class="badge">AuraLab Consultation Report</p>
        <h1 class="title" style="margin-top:8px;">AI 시뮬레이션 상담 리포트</h1>
        <p class="muted" style="margin-top:6px;">생성 시각: ${dateText}</p>
      </div>

      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">선택 항목</h2>
        <p class="sub" style="margin-top:8px;">
          시술/성형: ${report.procedure.label}<br/>
          상담 강도 표현: ${report.procedure.intensityLabel}<br/>
          목표 부위/의도: ${report.procedure.targetDescription}
        </p>
      </section>

      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">의사에게 이렇게 전달하세요</h2>
        <p class="sub" style="margin-top:8px;">${report.consultationGuide.clinicMessage}</p>
      </section>

      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">상담 체크리스트</h2>
        <ul style="margin-top:10px;">
          ${report.consultationGuide.checklist.map((item) => `<li class="sub">${item}</li>`).join("")}
        </ul>
      </section>

      ${
        symmetry
          ? `<section class="card">
        <h2 style="font-size:17px; font-weight:700;">안면 좌우대칭 분석 (MediaPipe 기반)</h2>
        <p class="sub" style="margin-top:8px;">
          대칭 점수: <strong>${symmetry.score}점 (${symmetry.grade})</strong><br/>
          ${symmetry.overview}
        </p>
        <ul style="margin-top:10px;">
          ${symmetry.findings.map((item) => `<li class="sub">${item}</li>`).join("")}
        </ul>
        <p class="notice" style="margin-top:10px; border-top:none; padding-top:0;">${symmetry.recommendation}</p>
      </section>`
          : ""
      }

      <section class="card">
        <h2 style="font-size:17px; font-weight:700; margin-bottom:10px;">시뮬레이션 결과 이미지</h2>
        <img src="${reportImageUrl}" alt="AI simulation result" />
      </section>

      <p class="notice">${report.disclaimer}</p>
    </div>
    <script>
      window.onload = () => { window.print(); };
    </script>
  </body>
</html>`;
    try {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    } catch {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);
      popup.location.href = blobUrl;
      setTimeout(() => URL.revokeObjectURL(blobUrl), 15_000);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    if (!nextFile) return;
    setGenerateError(null);
    latestLandmarksRef.current = null;
    void fileToDataUrl(nextFile)
      .then((imageDataUrlValue) => {
        setUploadedImage({
          imageDataUrl: imageDataUrlValue,
          fileName: nextFile.name,
        });
      })
      .catch((error) => {
        setGenerateError(
          error instanceof Error ? error.message : "이미지를 불러오지 못했습니다.",
        );
      });
  };

  const clearFile = () => {
    latestLandmarksRef.current = null;
    clearUploadedImage();
  };

  const updateSelectedIntensity = (rawValue: number) => {
    const nextValue = Math.max(
      0,
      Math.min(100, Number.isFinite(rawValue) ? rawValue : 0),
    );
    setIntensityByCategory(selectedCategory, nextValue);
  };

  const handleGenerate = async () => {
    if (sessionStatus !== "authenticated") {
      setGenerateError("AI 이미지 생성은 로그인 후 이용할 수 있습니다.");
      redirectToLogin();
      return;
    }

    if (!imageDataUrl || !imageRef.current || selectedMaskPoints.length === 0) {
      setGenerateError("얼굴 분석이 완료된 이미지를 업로드한 뒤 시술 좌표를 확인해주세요.");
      return;
    }

    try {
      setIsGenerating(true);
      setGenerateError(null);
      clearGeneratedResult();

      const imageBase64 = imageDataUrl;
      const maskBase64 = buildMaskDataUrl(
        imageRef.current.naturalWidth,
        imageRef.current.naturalHeight,
        selectedMaskPoints,
        selectedIntensity,
        selectedCategory
      );

      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64,
          maskBase64,
          selectedProcedure: selectedCategory,
          intensity: selectedIntensity,
          maskPoints: selectedMaskPoints,
        }),
      });

      const payload = (await response.json()) as SimulateApiResponse;

      if (response.status === 401) {
        setGenerateError(payload.error ?? "로그인 후 이용할 수 있습니다.");
        redirectToLogin();
        return;
      }

      if (!response.ok || !payload.imageUrl) {
        throw new Error(payload.error ?? "생성 요청에 실패했습니다.");
      }

      const nextUsedPrompt = payload.prompt ?? "";
      const report = buildConsultationReport();
      setGeneratedResult({
        generatedImageUrl: payload.imageUrl,
        usedPrompt: nextUsedPrompt,
        latestReport: report,
      });
    } catch (error) {
      setGenerateError(error instanceof Error ? error.message : "시뮬레이션 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadStory = async () => {
    if (!generatedImageUrl) return;

    try {
      setIsStoryDownloading(true);
      const response = await fetch(generatedImageUrl);
      if (!response.ok) {
        throw new Error("이미지 다운로드에 실패했습니다.");
      }

      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);

      const storyWidth = 1080;
      const storyHeight = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = storyWidth;
      canvas.height = storyHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("캔버스 생성에 실패했습니다.");
      }

      const gradient = ctx.createLinearGradient(0, 0, 0, storyHeight);
      gradient.addColorStop(0, "#f7fbff");
      gradient.addColorStop(1, "#edf4ff");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, storyWidth, storyHeight);

      const margin = 52;
      const frameWidth = storyWidth - margin * 2;
      const frameHeight = storyHeight - margin * 2;
      const imageScale = Math.min(frameWidth / bitmap.width, frameHeight / bitmap.height);
      const drawWidth = Math.round(bitmap.width * imageScale);
      const drawHeight = Math.round(bitmap.height * imageScale);
      const dx = Math.floor((storyWidth - drawWidth) / 2);
      const dy = Math.floor((storyHeight - drawHeight) / 2);

      ctx.fillStyle = "rgba(16, 24, 40, 0.12)";
      ctx.fillRect(dx + 8, dy + 10, drawWidth, drawHeight);
      ctx.drawImage(bitmap, dx, dy, drawWidth, drawHeight);

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `auralab-story-${Date.now()}.png`;
      link.click();
    } catch (error) {
      setGenerateError(error instanceof Error ? error.message : "스토리 규격 다운로드 중 오류가 발생했습니다.");
    } finally {
      setIsStoryDownloading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!latestReport || !generatedImageUrl) return;
    openReportWindow(latestReport, generatedImageUrl);
  };

  const handlePreviewReport = () => {
    if (!imageDataUrl || !hasFace) {
      setGenerateError("샘플 리포트 미리보기는 얼굴 분석 완료 후 사용할 수 있습니다.");
      return;
    }

    const previewReport = buildConsultationReport();
    openReportWindow(previewReport, imageDataUrl);
  };

  return {
    imageRef,
    canvasRef,
    handleImageLoad,
    fileName,
    previewUrl: imageDataUrl,
    isAnalyzerReady,
    isAnalyzing,
    analysisError,
    hasFace,
    selectedCategory,
    selectedLabel,
    selectedIntensity,
    isGenerating,
    isStoryDownloading,
    generateError,
    generatedImageUrl,
    usedPrompt,
    latestReport,
    procedures: PROCEDURE_CATEGORIES,
    setSelectedCategory,
    handleFileChange,
    clearFile,
    updateSelectedIntensity,
    analyzeImage,
    handleGenerate,
    handleDownloadStory,
    handleDownloadReport,
    handlePreviewReport,
  };
}
