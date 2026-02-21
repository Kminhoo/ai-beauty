"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, CardContent } from "@ai-avatar/ui";
import { LandingHeader } from "./LandingHeader";
import {
  Sparkles,
  Camera,
  Wand2,
  Activity,
  ShieldCheck,
  Zap,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  FlaskConical,
  Barcode,
  HeartPulse,
} from "lucide-react";

const features = [
  {
    icon: <Camera className="h-6 w-6 text-rose-500" />,
    title: "AI 성형 시뮬레이션",
    description:
      "얼굴 랜드마크 기반으로 시술/성형 결과를 생성하고 비교 리포트를 제공합니다.",
  },
  {
    icon: <HeartPulse className="h-6 w-6 text-fuchsia-500" />,
    title: "회복 체크",
    description:
      "부기·멍·통증·경과시간 입력으로 회복 경과 가능성과 주의 신호를 빠르게 분류합니다.",
  },
  {
    icon: <FlaskConical className="h-6 w-6 text-amber-500" />,
    title: "피부 성분 처방",
    description:
      "피부 사진과 민감도/알러지 정보를 분석해 추천 성분과 회피 성분, 루틴을 제안합니다.",
  },
  {
    icon: <Barcode className="h-6 w-6 text-indigo-500" />,
    title: "제품 매칭 점수",
    description:
      "바코드 또는 제품명 입력으로 내 피부 데이터 기반 적합도 점수와 사용 가이드를 제공합니다.",
  },
] as const;

const betaHighlights = [
  { label: "서비스 단계", value: "Closed Beta" },
  { label: "현재 워크플로우", value: "4개 AI 기능" },
  { label: "지원 환경", value: "모바일 · 데스크톱" },
] as const;

const lineup = [
  {
    icon: <Wand2 className="h-5 w-5 text-rose-500" />,
    title: "AI 성형 시뮬레이션",
    description: "시술/성형 항목 선택 후 결과 비교 및 상담용 리포트 다운로드",
    href: "/services",
  },
  {
    icon: <Activity className="h-5 w-5 text-fuchsia-500" />,
    title: "회복 체크",
    description: "시술 후 증상 입력으로 회복 경과/주의 신호 분류",
    href: "/recovery-check",
  },
  {
    icon: <FlaskConical className="h-5 w-5 text-amber-500" />,
    title: "피부 성분 처방",
    description: "피부 분석 기반 추천 성분·회피 성분·AM/PM 루틴 제안",
    href: "/skin-ingredient",
  },
  {
    icon: <Barcode className="h-5 w-5 text-indigo-500" />,
    title: "제품 매칭 점수",
    description: "내 피부 데이터와 화장품 성분의 매칭 점수 및 사용 가이드 제공",
    href: "/product-match",
  },
] as const;

const faqs = [
  {
    question: "결과가 실제 시술 결과와 완전히 같나요?",
    answer:
      "아니요. AuraLab은 상담 전 참고용 시뮬레이션입니다. 의료적 진단이나 시술 결과를 보장하지 않으며, 반드시 전문의와 상담하시기 바랍니다.",
  },
  {
    question: "내 사진이 AI 학습에 사용되나요?",
    answer:
      "업로드한 이미지와 생성 데이터는 서비스 운영 및 품질 개선 목적으로 처리될 수 있습니다.",
  },
  {
    question: "모바일에서도 고해상도로 보이나요?",
    answer:
      "네, 모든 기기에서 최적화된 고해상도 뷰어를 지원하며 모바일에서도 PC와 동일한 정밀 분석이 가능합니다.",
  },
  {
    question: "이미지는 얼마나 보관되나요?",
    answer:
      "생성 파일은 최소 7일간 보장되며 이후에는 언제든 삭제될 수 있습니다. 필요한 결과는 즉시 다운로드해 별도 저장하는 것을 권장합니다.",
  },
] as const;

export function LandingPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#fffcfd] pb-24 text-slate-950">
      <LandingHeader />
      {/* 2026 디자인 트렌드: 동적 오로라 배경 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-[10%] -top-[5%] h-[600px] w-[600px] rounded-full bg-rose-100/50 blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] h-[500px] w-[500px] rounded-full bg-fuchsia-100/40 blur-[100px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 lg:pt-20">
        {/* HERO SECTION: 비주얼 강화 */}
        <section className="relative overflow-hidden rounded-[3rem] border border-white/60 bg-white/30 p-8 shadow-[0_32px_64px_-16px_rgba(255,182,193,0.2)] backdrop-blur-2xl sm:p-12 lg:p-16">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="space-y-8">
              <Badge className="border-none bg-rose-500/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-rose-500">
                AuraLab AI Premium Beta
              </Badge>
              <h1 className="text-3xl font-black leading-[1.2] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                <span className="block">얼굴 분석부터</span>
                <span className="block">AI 시뮬레이션까지</span>
                <span className="block">회복·성분·제품 매칭</span>
              </h1>
              <p className="max-w-xl text-base font-medium leading-relaxed text-slate-600 sm:text-xl">
                AuraLab은 AI 성형 시뮬레이션을 시작으로 회복 체크, 피부 성분
                처방, 제품 매칭 점수까지 연결해 뷰티 의사결정을 한 곳에서
                돕습니다.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/services"
                  className="group flex h-14 items-center gap-2 rounded-2xl bg-rose-950 px-8 text-lg font-bold text-white transition-all hover:scale-[1.02] hover:bg-black active:scale-[0.98]"
                >
                  시뮬레이션 시작하기
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="#lineup"
                  className="flex h-14 items-center rounded-2xl border-2 border-rose-100 bg-white/60 px-8 text-lg font-bold text-rose-900 transition-all hover:bg-white"
                >
                  전체 기능 보기
                </Link>
              </div>

              {/* 베타 상태 지표 */}
              <div className="flex gap-8 border-t border-rose-100 pt-8">
                {betaHighlights.map((item) => (
                  <div key={item.label}>
                    <p className="text-lg font-black text-rose-700 sm:text-2xl">
                      {item.value}
                    </p>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 히어로 이미지 카드 (Before/After 인터랙티브 느낌) */}
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-rose-200 to-fuchsia-200 blur-2xl opacity-30" />
              <Card className="relative overflow-hidden rounded-[2.5rem] border-[8px] border-white bg-white/80 shadow-2xl">
                <CardContent className="p-0">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <div className="absolute inset-y-0 left-0 w-1/2 bg-[url('https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80')] bg-cover bg-center" />
                    <div className="absolute inset-y-0 right-0 w-1/2 bg-[url('https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=900&q=80')] bg-cover bg-center" />
                    <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-white/90 shadow-[0_0_15px_rgba(0,0,0,0.2)]" />
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-rose-500/90 px-6 py-2 text-sm font-black text-white backdrop-blur-md">
                      AI Preview
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* BETA NOTICE */}
        <div className="my-16 rounded-2xl border border-rose-100 bg-white/70 px-6 py-4 text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-rose-500">
            Beta Notice
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            현재 베타 운영 중이며, 일부 기능/속도/품질은 점진적으로 개선됩니다.
          </p>
        </div>

        {/* FEATURES SECTION: 카드 가독성 강화 */}
        <section className="space-y-12">
          <div className="text-center">
            <h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              비교할 수 없는 정밀함
            </h2>
            <p className="mt-4 text-slate-500">
              AuraLab의 AI는 당신의 아름다움을 데이터로 정의합니다.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card
                key={feature.title}
                className="rounded-[2rem] border-none bg-white/60 p-2 shadow-xl transition-transform hover:-translate-y-2"
              >
                <CardContent className="space-y-4 p-6">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-rose-50">
                    {feature.icon}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="text-sm font-medium leading-relaxed text-slate-500">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="lineup" className="mt-24 space-y-8">
          <div className="text-center">
            <h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              AuraLab 서비스 라인업
            </h2>
            <p className="mt-4 text-slate-500">
              필요한 기능부터 바로 시작하고, 결과를 다음 단계로 연결할 수 있습니다.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {lineup.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-[1.6rem] border border-white/70 bg-white/70 p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                  {item.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-rose-600">
                  바로 이동
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS SECTION: 단계별 비주얼화 */}
        <section
          id="how-it-works"
          className="mt-24 rounded-[3rem] bg-rose-950 p-8 text-white sm:p-16"
        >
          <div className="mb-12 text-center">
            <Badge className="mb-5 inline-flex items-center border-none bg-rose-500 px-3 py-1 text-xs font-bold tracking-wide text-white">
              Process
            </Badge>
            <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
              단 4단계면 충분합니다
            </h2>
          </div>
          <div className="grid gap-12 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "데이터 입력",
                desc: "사진 또는 제품 정보를 업로드해 분석 준비를 완료합니다.",
              },
              {
                step: "02",
                title: "AI 분석 실행",
                desc: "선택한 기능의 AI 모델이 결과를 생성하거나 분류합니다.",
              },
              {
                step: "03",
                title: "결과 비교/해석",
                desc: "시각 결과와 핵심 요약을 확인해 의사결정 기준을 정리합니다.",
              },
              {
                step: "04",
                title: "리포트 활용",
                desc: "다운로드한 결과를 기반으로 전문가 상담/루틴 설계를 진행합니다.",
              },
            ].map((s, idx) => (
              <div key={s.step} className="relative group">
                <div className="text-6xl font-black text-white/10 group-hover:text-rose-500/20 transition-colors">
                  {s.step}
                </div>
                <div className="mt-[-20px] pl-4">
                  <h3 className="text-xl font-bold mb-2">{s.title}</h3>
                  <p className="text-rose-100/60 text-sm leading-relaxed">
                    {s.desc}
                  </p>
                </div>
                {idx < 3 && (
                  <ChevronRight className="absolute -right-6 top-1/2 hidden h-8 w-8 text-white/20 lg:block" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* TRUST & FAQ: 신뢰도 확보 */}
        <section className="mt-24 grid gap-10 lg:grid-cols-2 lg:items-start">
          <Card className="self-start rounded-[2.5rem] border-none bg-rose-50 p-4 sm:p-8">
            <CardContent className="space-y-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-3xl font-black text-rose-950 leading-tight">
                안전하고 정직한 <br />
                AI 서비스 원칙
              </h2>
              <div className="space-y-4">
                {[
                  "의료법을 준수하며 의료 진단을 대체하지 않습니다.",
                  "과도한 성형 권장이 아닌 자연스러운 조화를 지향합니다.",
                  "입력 데이터 처리/보관/학습 정책은 공급자 약관 기준으로 투명하게 고지합니다.",
                ].map((text) => (
                  <div
                    key={text}
                    className="flex gap-3 text-sm font-bold text-rose-900/70"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-rose-500" />
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <h2 className="px-4 text-2xl font-black text-slate-950">
              자주 묻는 질문
            </h2>
            <div className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-[1.5rem] border border-slate-100 bg-white shadow-sm transition-all duration-300 hover:border-rose-200"
                  >
                    <Button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFaqIndex((prev) =>
                          prev === index ? null : index,
                        )
                      }
                      variant="outline"
                      className="flex h-auto w-full items-center justify-between border-none bg-transparent p-5 text-left font-bold text-slate-800 shadow-none outline-none hover:bg-transparent"
                    >
                      {faq.question}
                      <ChevronRight
                        className={`h-5 w-5 text-rose-400 transition-transform duration-300 ${
                          isOpen ? "rotate-90" : ""
                        }`}
                      />
                    </Button>
                    <div
                      className={`overflow-hidden px-5 transition-all duration-300 ease-out ${
                        isOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
                      }`}
                    >
                      <p
                        className={`pb-5 text-sm font-medium leading-relaxed text-slate-500 transition-all duration-300 ${
                          isOpen ? "translate-y-0" : "-translate-y-1"
                        }`}
                      >
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA: 행동 유도 */}
        <section className="mt-24 overflow-hidden rounded-[3rem] bg-gradient-to-br from-rose-500 to-fuchsia-600 p-8 text-center text-white shadow-2xl shadow-rose-200 sm:p-16">
          <div className="relative z-10">
            <h2 className="text-3xl font-black tracking-tight sm:text-5xl">
              가장 아름다운 &#39;나&#39;를 <br />
              데이터로 발견하세요
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg font-bold text-white/80">
              시뮬레이션, 회복 체크, 성분 처방, 제품 매칭까지
              <br className="hidden sm:block" /> 하나의 흐름으로 바로 시작할 수 있습니다.
            </p>
            <Link
              href="/services"
              className="mt-10 inline-flex h-16 items-center gap-2 rounded-2xl bg-white px-10 text-xl font-black text-rose-600 shadow-xl transition-all hover:scale-105 active:scale-95"
            >
              지금 체험 시작하기
              <Sparkles className="h-5 w-5 fill-rose-600" />
            </Link>
          </div>
        </section>

        {/* FOOTER: 마감 */}
        <footer className="mt-24 border-t border-slate-100 pt-12 text-center text-sm font-bold text-slate-400">
          <p>© 2026 AuraLab Beauty Tech. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
