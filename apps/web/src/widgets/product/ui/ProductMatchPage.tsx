"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Barcode, ScanLine, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Badge, Button, Card, CardContent, Input } from "@ai-avatar/ui";
import { StepSection, WorkflowPage } from "@/widgets/shared/ui/WorkflowShell";

type MatchResult = {
  matchScore: number;
  verdict: string;
  goodPoints: string[];
  cautionPoints: string[];
  usageAdvice: string[];
  ingredientHighlights: string[];
  disclaimer: string;
};

type MatchDraft = {
  barcode: string;
  brand: string;
  productName: string;
};

const DRAFT_STORAGE_KEY = "product-match-draft-v1";

type DetectedCode = { rawValue?: string };
type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<DetectedCode[]>;
};
type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorLike;

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === "undefined") return null;
  const ctor = (
    window as Window & {
      BarcodeDetector?: BarcodeDetectorCtor;
    }
  ).BarcodeDetector;
  return ctor ?? null;
}

function scoreTone(score: number) {
  if (score >= 80) return "bg-emerald-100 text-emerald-700";
  if (score >= 60) return "bg-amber-100 text-amber-700";
  return "bg-rose-100 text-rose-700";
}

export function ProductMatchPage() {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const [barcode, setBarcode] = useState("");
  const [brand, setBrand] = useState("");
  const [productName, setProductName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const canSubmit = useMemo(() => {
    return Boolean(barcode.trim() || (brand.trim() && productName.trim()));
  }, [barcode, brand, productName]);

  const stopScanner = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<MatchDraft>;
      if (typeof parsed.barcode === "string") setBarcode(parsed.barcode);
      if (typeof parsed.brand === "string") setBrand(parsed.brand);
      if (typeof parsed.productName === "string") setProductName(parsed.productName);
    } catch {
      // ignore broken draft
    }
  }, []);

  useEffect(() => {
    const draft: MatchDraft = { barcode, brand, productName };
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [barcode, brand, productName]);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  useEffect(() => {
    if (!isScannerOpen) {
      stopScanner();
      return;
    }

    const Detector = getBarcodeDetectorCtor();
    if (!Detector) {
      setScannerError("이 브라우저는 바코드 스캔을 지원하지 않습니다. 바코드를 직접 입력해주세요.");
      return;
    }

    let disposed = false;
    const detector = new Detector({
      formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39"],
    });

    const start = async () => {
      try {
        setScannerError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (disposed) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        scanTimerRef.current = window.setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes.find((c) => typeof c.rawValue === "string")?.rawValue?.trim();
            if (value) {
              setBarcode(value);
              setIsScannerOpen(false);
            }
          } catch {
            // keep scanning
          }
        }, 450);
      } catch {
        setScannerError("카메라 접근에 실패했습니다. 권한을 허용하거나 직접 입력해주세요.");
      }
    };

    void start();
    return () => {
      disposed = true;
      stopScanner();
    };
  }, [isScannerOpen]);

  const analyze = async () => {
    if (!canSubmit || isLoading) return;

    if (sessionStatus !== "authenticated") {
      router.push("/login?callbackUrl=%2Fproduct-match");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/product-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode, brand, productName }),
      });
      const payload = (await response.json()) as {
        error?: string;
        result?: MatchResult;
      };

      if (response.status === 401) {
        router.push("/login?callbackUrl=%2Fproduct-match");
        return;
      }

      if (response.status === 404) {
        setError(payload.error ?? "피부 분석 데이터가 없습니다.");
        return;
      }

      if (!response.ok || !payload.result) {
        throw new Error(payload.error ?? "매칭 분석에 실패했습니다.");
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
      title="Product Match Score"
      description="피부 분석 결과를 바탕으로 화장품 매칭 점수와 사용 가이드를 제공합니다."
    >
          <StepSection
            icon={<Barcode className="h-4 w-4" />}
            title="Step 1. 제품 정보 입력"
            description="바코드 또는 브랜드+제품명 중 한 가지를 입력하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">바코드</label>
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                    <Input
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder="예: 8801234567890"
                    />
                    <Button
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="h-10 rounded-xl bg-slate-800 px-3 text-xs text-white hover:bg-slate-700"
                    >
                      바코드 스캔
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-800">브랜드</label>
                    <Input
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="예: 라로슈포제"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-800">제품명</label>
                    <Input
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="예: 시카플라스트 밤"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  로그인 후 분석 버튼을 누르면 피부 분석 데이터와 매칭 점수를 계산합니다.
                </p>
              </CardContent>
            </Card>
          </StepSection>

          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-sm text-rose-700">
              <p>{error}</p>
              {error.includes("피부 분석 데이터") ? (
                <button
                  type="button"
                  onClick={() => router.push("/skin-ingredient")}
                  className="mt-2 text-xs font-semibold underline underline-offset-2"
                >
                  피부 성분 분석 먼저 진행하기
                </button>
              ) : null}
            </div>
          ) : null}

          <StepSection
            icon={<Sparkles className="h-4 w-4" />}
            title="Step 2. 매칭 결과 확인"
            description="점수, 성분 포인트, 사용 주의사항을 확인하세요."
          >
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-4 p-5">
                <Button
                  onClick={analyze}
                  disabled={!canSubmit || isLoading}
                  className="h-11 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                >
                  {isLoading ? "매칭 분석 중..." : "매칭 점수 분석"}
                </Button>

                {!result ? (
                  <p className="text-sm text-slate-600">
                    제품 정보를 입력하고 매칭 분석을 실행하면 점수와 설명이 표시됩니다.
                  </p>
                ) : (
                  <>
                    <Badge className={scoreTone(result.matchScore)}>
                      매칭 점수 {result.matchScore}점
                    </Badge>
                    <p className="text-sm text-slate-700">{result.verdict}</p>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">긍정 요인</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {result.goodPoints.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">주의 요인</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-amber-700">
                        {result.cautionPoints.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">사용 가이드</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {result.usageAdvice.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    </section>

                    <section>
                      <p className="text-sm font-semibold text-slate-900">주요 성분 포인트</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {result.ingredientHighlights.map((item, idx) => (
                          <Badge key={`${idx}-${item}`} variant="outline" className="border-slate-200 bg-white/80 text-slate-700">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    </section>

                    <p className="text-xs text-slate-500">{result.disclaimer}</p>
                  </>
                )}
              </CardContent>
            </Card>
          </StepSection>

      {isScannerOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">바코드 스캔</h3>
              <button
                type="button"
                onClick={() => setIsScannerOpen(false)}
                className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
              >
                닫기
              </button>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <video ref={videoRef} className="h-64 w-full object-cover" playsInline muted />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-full border border-white/60 bg-black/25 p-3 text-white">
                  <ScanLine size={18} />
                </div>
              </div>
            </div>
            {scannerError ? (
              <p className="mt-3 text-xs text-rose-600">{scannerError}</p>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                바코드를 화면 중앙에 맞추면 자동으로 인식합니다.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </WorkflowPage>
  );
}
