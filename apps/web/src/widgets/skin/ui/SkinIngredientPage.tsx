"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Camera, FlaskConical, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Badge, Button, Card, CardContent, Input, Slider } from "@ai-avatar/ui";
import { StepSection, WorkflowPage } from "@/widgets/shared/ui/WorkflowShell";
import { escapeHtml, openPrintReportWindow } from "@/shared/client/report-pdf";

type IngredientItem = {
  name: string;
  reason: string;
  usageHint?: string;
  caution?: string;
};

type SkinResult = {
  skinProfile: {
    hydration: number;
    sensitivity: number;
    pigmentation: number;
    sebum: number;
    barrier: number;
    summary: string;
  };
  recommendedIngredients: IngredientItem[];
  avoidIngredients: IngredientItem[];
  routine: {
    am: string[];
    pm: string[];
  };
  notes: string[];
  disclaimer: string;
};

type SkinDraft = {
  unknownMode: boolean;
  skinType: string;
  sensitivity: number;
  knownAllergies: string;
  skinConditions: string;
  avoidIngredients: string;
  concerns: string;
  images: string[];
};

const skinTypes = ["건성", "지성", "복합성", "민감성", "중성"] as const;
const DRAFT_STORAGE_KEY = "skin-ingredient-draft-v1";

function scoreTone(score: number) {
  if (score >= 75) return "bg-emerald-100 text-emerald-700";
  if (score >= 45) return "bg-amber-100 text-amber-700";
  return "bg-rose-100 text-rose-700";
}

export function SkinIngredientPage() {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const [unknownMode, setUnknownMode] = useState(false);
  const [skinType, setSkinType] = useState("");
  const [sensitivity, setSensitivity] = useState(3);
  const [knownAllergies, setKnownAllergies] = useState("");
  const [skinConditions, setSkinConditions] = useState("");
  const [avoidIngredients, setAvoidIngredients] = useState("");
  const [concerns, setConcerns] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SkinResult | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SkinDraft>;
      if (typeof parsed.unknownMode === "boolean") setUnknownMode(parsed.unknownMode);
      if (typeof parsed.skinType === "string") setSkinType(parsed.skinType);
      if (typeof parsed.sensitivity === "number") {
        setSensitivity(Math.max(0, Math.min(10, parsed.sensitivity)));
      }
      if (typeof parsed.knownAllergies === "string") setKnownAllergies(parsed.knownAllergies);
      if (typeof parsed.skinConditions === "string") setSkinConditions(parsed.skinConditions);
      if (typeof parsed.avoidIngredients === "string") setAvoidIngredients(parsed.avoidIngredients);
      if (typeof parsed.concerns === "string") setConcerns(parsed.concerns);
      if (Array.isArray(parsed.images)) {
        setImages(parsed.images.filter((v): v is string => typeof v === "string").slice(0, 3));
      }
    } catch {
      // ignore broken draft payload
    }
  }, []);

  useEffect(() => {
    const draft: SkinDraft = {
      unknownMode,
      skinType,
      sensitivity,
      knownAllergies,
      skinConditions,
      avoidIngredients,
      concerns,
      images,
    };
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [unknownMode, skinType, sensitivity, knownAllergies, skinConditions, avoidIngredients, concerns, images]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const canSubmit = images.length > 0 && !isLoading;
  const profile = result?.skinProfile;

  const scoreItems = useMemo(
    () =>
      profile
        ? [
            { key: "수분도", value: profile.hydration },
            { key: "민감도", value: profile.sensitivity },
            { key: "색소 신호", value: profile.pigmentation },
            { key: "유분 균형", value: profile.sebum },
            { key: "장벽 상태", value: profile.barrier },
          ]
        : [],
    [profile],
  );

  const onFilesChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (images.length >= 3) {
      setToast("사진은 최대 3장까지 업로드할 수 있습니다.");
      event.target.value = "";
      return;
    }

    const files = Array.from(event.target.files ?? []).slice(0, 3);
    const next = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ""));
            reader.onerror = () => reject(new Error("이미지 읽기에 실패했습니다."));
            reader.readAsDataURL(file);
          }),
      ),
    );

    const nextValid = next.filter(Boolean);
    setImages((prev) => {
      const room = Math.max(0, 3 - prev.length);
      if (nextValid.length > room) {
        setToast("최대 3장까지만 유지됩니다. 초과 이미지는 제외됐습니다.");
      }
      return [...prev, ...nextValid.slice(0, room)];
    });
    event.target.value = "";
  };

  const removeImageAt = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const analyze = async () => {
    if (!canSubmit) return;

    if (sessionStatus !== "authenticated") {
      setToast("피부 분석 실행은 로그인 후 이용할 수 있습니다.");
      router.push("/login?callbackUrl=%2Fskin-ingredient");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/skin-ingredient", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images,
          skinType: unknownMode ? "" : skinType,
          sensitivity: unknownMode ? undefined : sensitivity,
          knownAllergies: unknownMode ? "" : knownAllergies,
          skinConditions,
          avoidIngredients: unknownMode ? "" : avoidIngredients,
          concerns: unknownMode ? "" : concerns,
          unknownMode,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        result?: SkinResult;
      };

      if (response.status === 401) {
        setToast("피부 분석 실행은 로그인 후 이용할 수 있습니다.");
        router.push("/login?callbackUrl=%2Fskin-ingredient");
        return;
      }

      if (!response.ok || !payload.result) {
        throw new Error(payload.error ?? "피부 분석 요청에 실패했습니다.");
      }

      setResult(payload.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "분석 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!result) return;
    const dateText = new Date().toLocaleString("ko-KR");
    const imageHtml =
      images.length > 0
        ? `<section class="card">
            <h2 style="font-size:17px; font-weight:700; margin-bottom:10px;">입력 이미지</h2>
            <div class="grid">
              ${images
                .slice(0, 3)
                .map((src) => `<img src="${src}" alt="skin input image" />`)
                .join("")}
            </div>
          </section>`
        : "";

    const html = `
      <div>
        <p class="badge">AuraLab Skin Report</p>
        <h1 class="title" style="margin-top:8px;">피부 성분 분석 리포트</h1>
        <p class="muted" style="margin-top:6px;">생성 시각: ${escapeHtml(dateText)}</p>
      </div>
      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">입력 정보</h2>
        <p class="sub" style="margin-top:8px;">
          피부 타입: ${escapeHtml(skinType || "미입력")}<br/>
          민감도: ${sensitivity}/10<br/>
          알러지/회피 성분: ${escapeHtml(knownAllergies || avoidIngredients || "없음")}
        </p>
      </section>
      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">피부 요약</h2>
        <p class="sub" style="margin-top:8px;">${escapeHtml(result.skinProfile.summary)}</p>
      </section>
      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">추천 성분</h2>
        <ul style="margin-top:10px;">
          ${result.recommendedIngredients
            .map((item) => `<li class="sub"><strong>${escapeHtml(item.name)}</strong>: ${escapeHtml(item.reason)}</li>`)
            .join("")}
        </ul>
      </section>
      <section class="card">
        <h2 style="font-size:17px; font-weight:700;">회피 권장 성분</h2>
        <ul style="margin-top:10px;">
          ${result.avoidIngredients
            .map((item) => `<li class="sub"><strong>${escapeHtml(item.name)}</strong>: ${escapeHtml(item.reason)}</li>`)
            .join("")}
        </ul>
      </section>
      ${imageHtml}
      <p class="notice">${escapeHtml(result.disclaimer)}</p>
    `;

    const opened = openPrintReportWindow({
      title: "AuraLab Skin Report",
      bodyHtml: html,
    });
    if (!opened) {
      setToast("리포트 창을 열 수 없습니다. 팝업 허용 후 다시 시도해주세요.");
    }
  };

  return (
    <WorkflowPage
      title="Skin Ingredient Prescription"
      description="피부 상태를 분석해 추천 성분과 회피 성분, 루틴을 제안합니다."
    >
      {toast ? (
        <div className="pointer-events-none fixed right-4 top-20 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      ) : null}
          <StepSection
            icon={<FlaskConical className="h-4 w-4" />}
            title="Step 1. 피부 정보 입력"
            description="피부 타입, 민감도, 알러지/피부 고민 정보를 입력하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">피부 정보 모드</p>
                    <Button
                      type="button"
                      onClick={() => setUnknownMode((prev) => !prev)}
                      variant="outline"
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        unknownMode
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      잘 모르겠어요
                    </Button>
                  </div>
                  {unknownMode ? (
                    <p className="text-xs text-slate-500">
                      현재 피부상태와 사진만으로 분석합니다. 피부타입/민감도/성분 입력은 비활성화됩니다.
                    </p>
                  ) : null}
                </div>

                <div className={`space-y-2 ${unknownMode ? "opacity-45" : ""}`}>
                  <p className="text-sm font-semibold text-slate-800">피부 타입</p>
                  <div className="flex flex-wrap gap-2">
                    {skinTypes.map((type) => {
                      const active = skinType === type;
                      return (
                        <Button
                          key={type}
                          type="button"
                          disabled={unknownMode}
                          onClick={() => setSkinType(type)}
                          variant="outline"
                          className={`rounded-full border px-3 py-1.5 text-xs ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}
                        >
                          {type}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">민감도 (0~10)</label>
                  <div className="grid grid-cols-[1fr_80px] gap-3">
                    <Slider
                      min={0}
                      max={10}
                      step={1}
                      value={[sensitivity]}
                      disabled={unknownMode}
                      onValueChange={(value: number[]) => setSensitivity(value[0] ?? 0)}
                      className="w-full accent-slate-800"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      value={sensitivity}
                      disabled={unknownMode}
                      onChange={(e) => setSensitivity(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className={`space-y-2 ${unknownMode ? "opacity-45" : ""}`}>
                  <label className="text-sm font-semibold text-slate-800">알러지/피해야 할 성분</label>
                  <Input
                    value={knownAllergies}
                    disabled={unknownMode}
                    onChange={(e) => setKnownAllergies(e.target.value)}
                    placeholder="예: 향료, 라놀린, 프로폴리스"
                  />
                  <Input
                    value={avoidIngredients}
                    disabled={unknownMode}
                    onChange={(e) => setAvoidIngredients(e.target.value)}
                    placeholder="예: 레티놀 고농도, AHA 고농도"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">현재 피부상태/고민</label>
                  <textarea
                    value={skinConditions}
                    onChange={(e) => setSkinConditions(e.target.value)}
                    className="h-20 w-full resize-none rounded-xl border border-slate-200 bg-white/90 p-3 text-sm outline-none focus:border-slate-400"
                    placeholder="예: 최근 열감/당김 심함, 트러블 반복"
                  />
                  <textarea
                    value={concerns}
                    disabled={unknownMode}
                    onChange={(e) => setConcerns(e.target.value)}
                    className="h-20 w-full resize-none rounded-xl border border-slate-200 bg-white/90 p-3 text-sm outline-none focus:border-slate-400"
                    placeholder="예: 색소, 모공, 유수분 밸런스, 각질"
                  />
                </div>
              </CardContent>
            </Card>
          </StepSection>

          <StepSection
            icon={<Camera className="h-4 w-4" />}
            title="Step 2. 피부 사진 업로드"
            description="자연광 또는 균일 조명의 보정 없는 사진을 권장합니다."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <label
                  htmlFor="skin-images"
                  className="glass-pane flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 px-4 text-center transition-colors hover:border-slate-400"
                >
                  <p className="text-sm font-semibold text-slate-900">사진 업로드</p>
                  <p className="mt-1 text-xs text-slate-500">
                    최대 3장까지 등록 가능
                  </p>
                  <span className="mt-3 inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
                    이미지 선택
                  </span>
                </label>
                <input
                  id="skin-images"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={onFilesChange}
                  className="hidden"
                />

                {images.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {images.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(0, 16)}`}
                        className="group relative h-24 overflow-hidden rounded-lg border border-slate-200 bg-white"
                      >
                        <Image src={src} alt={`업로드 이미지 ${idx + 1}`} fill unoptimized className="object-cover" />
                        <Button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          variant="outline"
                          className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-none bg-black/70 p-0 text-sm font-semibold text-white opacity-100 shadow-none transition hover:bg-black/75 md:opacity-0 md:group-hover:opacity-100"
                          aria-label={`이미지 ${idx + 1} 제거`}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </StepSection>

          {error ? <p className="px-1 text-sm text-rose-600">{error}</p> : null}

          <StepSection
            icon={<Sparkles className="h-4 w-4" />}
            title="Step 3. 분석 결과 확인"
            description="추천 성분, 회피 성분, AM/PM 루틴을 확인하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <Button onClick={analyze} disabled={!canSubmit} className="h-11 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800">
                  {isLoading ? "AI 분석 중..." : "피부 분석 시작"}
                </Button>

                {!result ? (
                  <p className="text-sm text-slate-600">
                    피부 분석을 실행하면 수분/민감/색소 지표와 추천 성분이 표시됩니다.
                  </p>
                ) : (
                  <>
                    <Button
                      type="button"
                      onClick={handleDownloadReport}
                      className="h-9 rounded-xl bg-slate-800 px-3 text-xs text-white hover:bg-slate-700"
                    >
                      결과 PDF 저장
                    </Button>
                    {profile ? (
                      <div className="space-y-3">
                        <p className="text-sm text-slate-700">{profile.summary}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {scoreItems.map((item) => (
                            <div key={item.key} className="rounded-xl border border-slate-200 bg-white/80 p-2">
                              <p className="text-xs text-slate-600">{item.key}</p>
                              <Badge
                                className={`mt-1 px-2 py-0.5 text-[10px] font-semibold leading-tight ${scoreTone(item.value)}`}
                              >
                                {item.value}점
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <section>
                      <p className="text-sm font-semibold text-slate-900">추천 성분</p>
                      <div className="mt-2 space-y-2">
                        {result.recommendedIngredients.map((item, idx) => (
                          <div key={`${item.name}-${idx}`} className="rounded-xl border border-slate-200 bg-white/85 p-3">
                            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                            <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                            {item.usageHint ? <p className="mt-1 text-xs text-slate-500">사용 팁: {item.usageHint}</p> : null}
                            {item.caution ? <p className="mt-1 text-xs text-amber-700">주의: {item.caution}</p> : null}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">회피 권장 성분</p>
                      <div className="mt-2 space-y-2">
                        {result.avoidIngredients.map((item, idx) => (
                          <div key={`${item.name}-${idx}`} className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                            <p className="text-sm font-semibold text-rose-800">{item.name}</p>
                            <p className="mt-1 text-xs text-rose-700">{item.reason}</p>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-white/85 p-3">
                        <p className="text-sm font-semibold text-slate-900">AM 루틴</p>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                          {result.routine.am.map((step, idx) => (
                            <li key={`${idx}-${step}`}>{step}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white/85 p-3">
                        <p className="text-sm font-semibold text-slate-900">PM 루틴</p>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                          {result.routine.pm.map((step, idx) => (
                            <li key={`${idx}-${step}`}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">추가 노트</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {result.notes.map((note, idx) => (
                          <li key={`${idx}-${note}`}>{note}</li>
                        ))}
                      </ul>
                    </section>

                    <p className="text-xs text-slate-500">{result.disclaimer}</p>
                  </>
                )}
              </CardContent>
            </Card>
          </StepSection>
    </WorkflowPage>
  );
}
