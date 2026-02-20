"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AlertTriangle, Camera, ClipboardList } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Badge, Button, Card, CardContent, Input } from "@ai-avatar/ui";
import { StepSection, WorkflowPage } from "@/widgets/shared/ui/WorkflowShell";

type RiskLevel = "reassuring" | "caution" | "urgent";

type RecoveryResult = {
  riskLevel: RiskLevel;
  summary: string;
  reasons: string[];
  nextActions: string[];
  redFlags: string[];
  recommendedWindow: string;
  disclaimer: string;
};

type RecoveryDraft = {
  procedureType: string;
  elapsedTimeText: string;
  painScore: number;
  notes: string;
  symptoms: string[];
  images: string[];
};

const DRAFT_STORAGE_KEY = "recovery-check-draft-v1";

const symptomOptions = [
  "붓기",
  "멍",
  "열감",
  "악화되는 비대칭",
  "분비물/고름",
  "감각 이상",
  "지속 출혈",
] as const;

function riskMeta(level: RiskLevel) {
  if (level === "urgent") {
    return { label: "즉시 진료 권고", className: "bg-rose-100 text-rose-700" };
  }
  if (level === "caution") {
    return { label: "주의 관찰", className: "bg-amber-100 text-amber-700" };
  }
  return { label: "회복 경과 가능성", className: "bg-emerald-100 text-emerald-700" };
}

export function RecoveryCheckPage() {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const [procedureType, setProcedureType] = useState("");
  const [elapsedTimeText, setElapsedTimeText] = useState("");
  const [painScore, setPainScore] = useState(3);
  const [notes, setNotes] = useState("");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecoveryResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const canSubmit =
    procedureType.trim().length > 0 &&
    elapsedTimeText.trim().length > 0 &&
    images.length > 0 &&
    !isLoading;
  const risk = useMemo(
    () => (result ? riskMeta(result.riskLevel) : null),
    [result],
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<RecoveryDraft>;
      if (typeof parsed.procedureType === "string") setProcedureType(parsed.procedureType);
      if (typeof parsed.elapsedTimeText === "string") setElapsedTimeText(parsed.elapsedTimeText);
      if (typeof parsed.painScore === "number") setPainScore(Math.max(0, Math.min(10, parsed.painScore)));
      if (typeof parsed.notes === "string") setNotes(parsed.notes);
      if (Array.isArray(parsed.symptoms)) setSymptoms(parsed.symptoms.filter((v): v is string => typeof v === "string"));
      if (Array.isArray(parsed.images)) setImages(parsed.images.filter((v): v is string => typeof v === "string").slice(0, 3));
    } catch {
      // ignore broken draft payload
    }
  }, []);

  useEffect(() => {
    const draft: RecoveryDraft = {
      procedureType,
      elapsedTimeText,
      painScore,
      notes,
      symptoms,
      images,
    };
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [procedureType, elapsedTimeText, painScore, notes, symptoms, images]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const toggleSymptom = (value: string) => {
    setSymptoms((prev) =>
      prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value],
    );
  };

  const analyze = async () => {
    if (!canSubmit) return;

    if (sessionStatus !== "authenticated") {
      setToast("분석 실행은 로그인 후 이용할 수 있습니다.");
      router.push("/login?callbackUrl=%2Frecovery-check");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/recovery-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images,
          procedureType,
          elapsedTimeText,
          painScore,
          symptoms,
          notes,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        result?: RecoveryResult;
      };

      if (response.status === 401) {
        setToast("분석 실행은 로그인 후 이용할 수 있습니다.");
        router.push("/login?callbackUrl=%2Frecovery-check");
        return;
      }

      if (!response.ok || !payload.result) {
        throw new Error(payload.error ?? "분석 요청에 실패했습니다.");
      }

      setResult(payload.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "분석 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <WorkflowPage
      title="Recovery Check"
      description="시술/성형 후 증상을 입력하면 AI가 회복 경과 여부를 분류해드립니다."
    >
      {toast ? (
        <div className="pointer-events-none fixed right-4 top-20 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      ) : null}
          <StepSection
            icon={<ClipboardList className="h-4 w-4" />}
            title="Step 1. 증상 정보 입력"
            description="시술 종류, 경과 시간, 통증과 증상을 입력하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">시술/성형 종류</label>
                  <Input
                    value={procedureType}
                    onChange={(e) => setProcedureType(e.target.value)}
                    placeholder="예: 보톡스, 필러, 코성형"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">경과 시간</label>
                  <Input
                    value={elapsedTimeText}
                    onChange={(e) => setElapsedTimeText(e.target.value)}
                    placeholder="예: 시술 후 36시간, 수술 후 4일"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">주관적 통증 (0~10)</label>
                  <div className="grid grid-cols-[1fr_80px] gap-3">
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={painScore}
                      onChange={(e) => setPainScore(Number(e.target.value))}
                      className="w-full accent-slate-800"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      value={painScore}
                      onChange={(e) => setPainScore(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-800">증상 선택</p>
                  <div className="flex flex-wrap gap-2">
                    {symptomOptions.map((item) => {
                      const active = symptoms.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleSymptom(item)}
                          className={`rounded-full border px-3 py-1.5 text-xs ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">추가 메모 (선택)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="h-24 w-full rounded-xl border border-slate-200 bg-white/90 p-3 text-sm outline-none focus:border-slate-400"
                    placeholder="예: 아침보다 저녁에 붓기가 심해짐, 열감 동반"
                  />
                </div>
              </CardContent>
            </Card>
          </StepSection>

          <StepSection
            icon={<Camera className="h-4 w-4" />}
            title="Step 2. 부위 사진 업로드"
            description="증상이 보이는 부위를 최대 3장까지 등록하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <label
                  htmlFor="recovery-images"
                  className="glass-pane flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 px-4 text-center transition-colors hover:border-slate-400"
                >
                  <p className="text-sm font-semibold text-slate-900">사진 업로드</p>
                  <p className="mt-1 text-xs text-slate-500">
                    붓기/멍/비대칭이 보이도록 가까운 거리에서 촬영한 이미지 권장
                  </p>
                  <span className="mt-3 inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
                    이미지 선택
                  </span>
                </label>
                <input
                  ref={fileInputRef}
                  id="recovery-images"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={onFilesChange}
                  className="hidden"
                />

                {images.length > 0 ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      {images.map((src, idx) => (
                        <div
                          key={`${idx}-${src.slice(0, 16)}`}
                          className="group relative h-24 overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <Image
                            src={src}
                            alt={`업로드 이미지 ${idx + 1}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeImageAt(idx)}
                            className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-sm font-semibold text-white opacity-100 transition md:opacity-0 md:group-hover:opacity-100"
                            aria-label={`이미지 ${idx + 1} 제거`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white/80 px-3 py-2">
                      <p className="text-xs text-slate-600">선택된 이미지: {images.length}장</p>
                      <button
                        type="button"
                        onClick={() => setImages([])}
                        className="text-xs font-medium text-slate-700 underline underline-offset-2"
                      >
                        초기화
                      </button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </StepSection>

          {error ? <p className="px-1 text-sm text-rose-600">{error}</p> : null}

          <StepSection
            icon={<AlertTriangle className="h-4 w-4" />}
            title="Step 3. AI 회복 분류 결과"
            description="회복 경과 가능성, 주의 관찰, 즉시 진료 권고로 분류됩니다."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <Button
                  onClick={analyze}
                  disabled={!canSubmit}
                  className="h-11 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                >
                  {isLoading ? "AI 분석 중..." : "회복 상태 분석"}
                </Button>

                {!result ? (
                  <p className="text-sm text-slate-600">
                    입력 후 분석 버튼을 누르면 위험도 분류 결과가 표시됩니다.
                  </p>
                ) : (
                  <>
                    <Badge className={risk?.className}>{risk?.label}</Badge>
                    <p className="text-sm text-slate-700">{result.summary}</p>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">판단 근거</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {result.reasons.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">권장 행동</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {result.nextActions.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">즉시 확인할 위험 신호</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-rose-700">
                        {result.redFlags.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <p className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600">
                      재평가 권장: {result.recommendedWindow}
                    </p>
                    <p className="text-xs text-slate-500">{result.disclaimer}</p>
                  </>
                )}
              </CardContent>
            </Card>
          </StepSection>
    </WorkflowPage>
  );
}
