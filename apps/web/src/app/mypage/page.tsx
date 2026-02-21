import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LandingHeader } from "@/widgets/landing/ui/LandingHeader";
import { InlineNameEditor } from "@/widgets/mypage/ui/InlineNameEditor";
import { buildPageMetadata } from "@/shared/seo";
import { Badge, Card, CardContent } from "@ai-avatar/ui";
import { getInternalApiHeaders } from "@/shared/server/internal-api";

export const metadata: Metadata = buildPageMetadata({
  title: "마이페이지",
  description: "로그인된 사용자 계정 정보를 확인하는 페이지입니다.",
  path: "/mypage",
  noIndex: true,
});

type UserSummary = {
  id: string;
  email: string | null;
  name: string | null;
  displayName: string;
  profileImage: string | null;
  createdAt: string;
  updatedAt: string;
  providers: string[];
  skinProfile: {
    exists: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  };
  recentAnalysisLogs: Array<{
    id: string;
    feature: "SIMULATE" | "RECOVERY_CHECK" | "SKIN_INGREDIENT" | "PRODUCT_MATCH";
    title: string;
    summary: string | null;
    meta?: Record<string, unknown> | null;
    createdAt: string;
  }>;
};

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("ko-KR");
}

function formatDateOnly(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}년 ${mm}월 ${dd}일`;
}

function providerLabel(provider: string) {
  if (provider === "GOOGLE") return "Google";
  if (provider === "NAVER") return "Naver";
  if (provider === "KAKAO") return "Kakao";
  return provider;
}

function featureLabel(feature: UserSummary["recentAnalysisLogs"][number]["feature"]) {
  switch (feature) {
    case "SIMULATE":
      return "AI 성형";
    case "RECOVERY_CHECK":
      return "회복 체크";
    case "SKIN_INGREDIENT":
      return "피부 성분";
    case "PRODUCT_MATCH":
      return "제품 매칭";
    default:
      return feature;
  }
}

function featureBadgeTone(feature: UserSummary["recentAnalysisLogs"][number]["feature"]) {
  switch (feature) {
    case "SIMULATE":
      return "bg-rose-100 text-rose-700";
    case "RECOVERY_CHECK":
      return "bg-amber-100 text-amber-700";
    case "SKIN_INGREDIENT":
      return "bg-sky-100 text-sky-700";
    case "PRODUCT_MATCH":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function toMetaObject(meta: unknown) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return null;
  }
  return meta as Record<string, unknown>;
}

function readMetaString(meta: Record<string, unknown> | null, key: string) {
  const value = meta?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readMetaNumber(meta: Record<string, unknown> | null, key: string) {
  const value = meta?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readMetaStringArray(meta: Record<string, unknown> | null, key: string) {
  const value = meta?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function historyDetailLines(log: UserSummary["recentAnalysisLogs"][number]) {
  const meta = toMetaObject(log.meta);
  if (!meta) return [];

  if (log.feature === "SKIN_INGREDIENT") {
    const hydration = readMetaNumber(meta, "hydration");
    const sensitivity = readMetaNumber(meta, "sensitivity");
    const pigmentation = readMetaNumber(meta, "pigmentation");
    const sebum = readMetaNumber(meta, "sebum");
    const barrier = readMetaNumber(meta, "barrier");
    const skinSummary = readMetaString(meta, "skinSummary");
    const skinType = readMetaString(meta, "skinType");
    const recommended = readMetaStringArray(meta, "recommendedIngredients").slice(0, 6);
    const avoid = readMetaStringArray(meta, "avoidIngredients").slice(0, 6);
    const lines: string[] = [];

    const normalizedSummary = (log.summary ?? "").trim();
    if (skinSummary && skinSummary !== normalizedSummary) {
      lines.push(`전체 평가: ${skinSummary}`);
    }
    if (hydration !== null) lines.push(`세부 점수 - 수분: ${Math.round(hydration)}/100`);
    if (sensitivity !== null) lines.push(`세부 점수 - 민감: ${Math.round(sensitivity)}/100`);
    if (pigmentation !== null) lines.push(`세부 점수 - 색소: ${Math.round(pigmentation)}/100`);
    if (sebum !== null) lines.push(`세부 점수 - 유분: ${Math.round(sebum)}/100`);
    if (barrier !== null) lines.push(`세부 점수 - 장벽: ${Math.round(barrier)}/100`);
    if (skinType) lines.push(`입력 피부타입: ${skinType}`);
    if (recommended.length > 0) lines.push(`추천 성분: ${recommended.join(", ")}`);
    if (avoid.length > 0) lines.push(`비추천 성분: ${avoid.join(", ")}`);
    return lines;
  }

  if (log.feature === "SIMULATE") {
    const selectedProcedure = readMetaString(meta, "selectedProcedure");
    const intensity = readMetaNumber(meta, "intensity");
    const maskPointCount = readMetaNumber(meta, "maskPointCount");
    const lines: string[] = [];
    if (selectedProcedure) lines.push(`선택 시술/성형: ${selectedProcedure}`);
    if (intensity !== null) lines.push(`강도: ${Math.round(intensity)}/100`);
    if (maskPointCount !== null) lines.push(`편집 영역 포인트: ${Math.round(maskPointCount)}개`);
    return lines;
  }

  if (log.feature === "RECOVERY_CHECK") {
    const procedureType = readMetaString(meta, "procedureType");
    const elapsedTimeText = readMetaString(meta, "elapsedTimeText");
    const painScore = readMetaNumber(meta, "painScore");
    const riskLevel = readMetaString(meta, "riskLevel");
    const lines: string[] = [];
    if (procedureType) lines.push(`시술/수술: ${procedureType}`);
    if (elapsedTimeText) lines.push(`경과 시간: ${elapsedTimeText}`);
    if (painScore !== null) lines.push(`통증 점수: ${Math.round(painScore)}/10`);
    if (riskLevel) lines.push(`위험도: ${riskLevel}`);
    return lines;
  }

  if (log.feature === "PRODUCT_MATCH") {
    const brand = readMetaString(meta, "brand");
    const productName = readMetaString(meta, "productName");
    const barcode = readMetaString(meta, "barcode");
    const lines: string[] = [];
    if (brand || productName) lines.push(`제품: ${[brand, productName].filter(Boolean).join(" ")}`);
    if (!brand && !productName && barcode) lines.push(`바코드: ${barcode}`);
    return lines;
  }

  return [];
}

function latestSkinLog(summary: UserSummary | null) {
  if (!summary) return null;
  return summary.recentAnalysisLogs.find((log) => log.feature === "SKIN_INGREDIENT") ?? null;
}

export default async function MyPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const response = await fetch(
    `${API_BASE_URL}/auth/users/${session.user.id}/summary`,
    {
      method: "GET",
      headers: getInternalApiHeaders(),
      cache: "no-store",
    },
  );
  const userSummary = (await response.json().catch(() => null)) as UserSummary | null;
  const recentSkinLog = latestSkinLog(userSummary);
  const recentSkinMeta = toMetaObject(recentSkinLog?.meta);
  const recentSkinSummary =
    readMetaString(recentSkinMeta, "skinSummary") ?? recentSkinLog?.summary ?? null;
  const recentSkinScores = [
    { label: "수분", value: readMetaNumber(recentSkinMeta, "hydration") },
    { label: "민감", value: readMetaNumber(recentSkinMeta, "sensitivity") },
    { label: "색소", value: readMetaNumber(recentSkinMeta, "pigmentation") },
    { label: "유분", value: readMetaNumber(recentSkinMeta, "sebum") },
    { label: "장벽", value: readMetaNumber(recentSkinMeta, "barrier") },
  ].filter((item) => item.value !== null);

  return (
    <>
      <LandingHeader />
      <main className="relative min-h-screen overflow-x-hidden py-6">
        <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-pink-200/65 blur-3xl" />
        <div className="pointer-events-none absolute right-[-80px] top-24 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />

        <div className="relative z-10 mx-auto w-full max-w-5xl px-3 sm:px-5">
          <header className="glass-card mb-6 rounded-[2rem] p-5 sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              AuraLab
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              마이페이지
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              계정 정보와 최근 분석 상태를 확인할 수 있습니다.
            </p>
          </header>

          {!response.ok || !userSummary ? (
            <Card className="glass-card rounded-[1.4rem]">
              <CardContent className="space-y-3 p-5">
                <p className="text-sm text-rose-600">사용자 정보를 불러오지 못했습니다.</p>
                <p className="text-xs text-slate-500">잠시 후 다시 시도해주세요.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <Card className="glass-card rounded-[1.6rem]">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-center gap-3">
                    {userSummary.profileImage ? (
                      <div className="relative h-14 w-14 overflow-hidden rounded-full border border-slate-200 bg-white">
                        <Image
                          src={userSummary.profileImage}
                          alt="프로필 이미지"
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-white text-lg font-semibold text-slate-700">
                        {(userSummary.name ?? userSummary.email ?? "U").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <InlineNameEditor
                        initialName={
                          userSummary.displayName
                        }
                      />
                      <p className="text-xs text-slate-500">{userSummary.email ?? "이메일 없음"}</p>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs text-slate-700">
                    <p>
                      <span className="font-semibold">가입일:</span>{" "}
                      {formatDateOnly(userSummary.createdAt)}
                    </p>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white/80 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      연결된 소셜 계정
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {userSummary.providers.length > 0 ? (
                        userSummary.providers.map((provider) => (
                          <Badge
                            key={provider}
                            variant="outline"
                            className="border-slate-200 bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                          >
                            {providerLabel(provider)}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">연결된 소셜 계정 정보 없음</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card rounded-[1.6rem]">
                <CardContent className="space-y-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">분석 데이터 상태</p>
                    <p className="mt-1 text-xs text-slate-500">
                      마지막 피부 성분 분석 결과를 요약해 보여줍니다.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white/85 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">최근 피부 분석</p>
                      <Badge
                        className={`px-2 py-0.5 text-[10px] font-semibold ${
                          recentSkinLog
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {recentSkinLog ? "기록 있음" : "없음"}
                      </Badge>
                    </div>
                    {!recentSkinLog ? (
                      <p className="mt-3 text-xs text-slate-500">
                        아직 피부 성분 분석 기록이 없습니다.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2 text-xs text-slate-700">
                        <p>
                          <span className="font-semibold">최근 업데이트:</span>{" "}
                          {formatDateOnly(recentSkinLog.createdAt)}
                        </p>
                        <p className="text-sm leading-relaxed text-slate-800">
                          {recentSkinSummary ?? "전체 평가 정보 없음"}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSkinScores.length > 0 ? (
                            recentSkinScores.map((score) => (
                              <Badge
                                key={score.label}
                                variant="outline"
                                className="border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {score.label} {Math.round(score.value ?? 0)}/100
                              </Badge>
                            ))
                          ) : (
                            <p className="text-xs text-slate-500">세부 점수 정보 없음</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <Link
                      href="/skin-ingredient"
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white/90 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      피부 성분 분석 하러가기
                    </Link>
                    <Link
                      href="/product-match"
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800"
                    >
                      제품 매칭 점수 확인
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[1.6rem] border border-slate-200 bg-white shadow-sm lg:col-span-2">
                <CardContent className="space-y-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">최근 분석 히스토리</p>
                    <p className="mt-1 text-sm text-slate-600">
                      가장 최근 실행한 분석 5건을 표시합니다.
                    </p>
                  </div>

                  {userSummary.recentAnalysisLogs.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white/80 p-4 text-xs text-slate-500">
                      아직 저장된 분석 히스토리가 없습니다.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {userSummary.recentAnalysisLogs.map((log) => {
                        const detailLines = historyDetailLines(log);
                        return (
                          <div key={log.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900">{log.title}</p>
                                <p className="mt-1 text-sm text-slate-700">{log.summary ?? "요약 정보 없음"}</p>
                                {detailLines.length > 0 ? (
                                  <div className="mt-2 space-y-1">
                                    {detailLines.map((line) => (
                                      <p key={`${log.id}-${line}`} className="text-xs leading-relaxed text-slate-700">
                                        {line}
                                      </p>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                              <Badge
                                className={`shrink-0 px-2 py-0.5 text-[10px] font-semibold ${featureBadgeTone(log.feature)}`}
                              >
                                {featureLabel(log.feature)}
                              </Badge>
                            </div>
                            <p className="mt-2 text-xs text-slate-500">
                              {formatDateTime(log.createdAt)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
