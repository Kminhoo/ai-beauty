"use client";

import { Camera, Sparkles, Wand2 } from "lucide-react";
import { UploadPanel } from "@/features/services/ui/UploadPanel";
import { ProcedurePanel } from "@/features/services/ui/ProcedurePanel";
import { ResultPanel } from "@/features/services/ui/ResultPanel";
import { useServicesSimulator } from "@/features/services/model/useServicesSimulator";

function SectionShell({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[2rem] border border-white/70 bg-white/38 p-4 backdrop-blur-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.75)]">
          {icon}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
            {title}
          </h2>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ServicesSimulator() {
  const simulator = useServicesSimulator();

  return (
    <main className="relative min-h-screen overflow-x-hidden py-6">
      <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-pink-200/65 blur-3xl" />
      <div className="pointer-events-none absolute right-[-80px] top-24 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-72 w-72 rounded-full bg-amber-50/80 blur-3xl" />

      <div className="mx-auto w-full max-w-5xl px-3 sm:px-5">
        <header className="glass-card mb-6 rounded-[2rem] p-5 sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            AuraLab
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            AI Beauty Simulator
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
            사진 업로드, 시술 선택, 강도 조절, 결과 확인까지 한 번에 진행합니다.
          </p>
        </header>

        <div className="space-y-6">
          <SectionShell
            icon={<Camera className="h-4 w-4" />}
            title="Step 1. 얼굴 이미지"
            description="정면 얼굴 사진 업로드 후 자동 분석"
          >
            <UploadPanel
              previewUrl={simulator.previewUrl}
              fileName={simulator.fileName}
              canvasRef={simulator.canvasRef}
              isAnalyzerReady={simulator.isAnalyzerReady}
              isAnalyzing={simulator.isAnalyzing}
              hasFace={simulator.hasFace}
              analysisError={simulator.analysisError}
              onFileChange={simulator.handleFileChange}
              onClearFile={simulator.clearFile}
              onAnalyze={() => void simulator.analyzeImage()}
              onImageLoad={simulator.handleImageLoad}
            />
          </SectionShell>

          <SectionShell
            icon={<Wand2 className="h-4 w-4" />}
            title="Step 2. 시술 선택"
            description="시술/성형 항목 선택 후 강도 설정"
          >
            <ProcedurePanel
              procedures={simulator.procedures}
              selectedCategory={simulator.selectedCategory}
              selectedLabel={simulator.selectedLabel}
              selectedIntensity={simulator.selectedIntensity}
              hasImage={Boolean(simulator.previewUrl)}
              isAnalyzerReady={simulator.isAnalyzerReady}
              hasFace={simulator.hasFace}
              isGenerating={simulator.isGenerating}
              isAnalyzing={simulator.isAnalyzing}
              onSelectCategory={simulator.setSelectedCategory}
              onChangeIntensity={simulator.updateSelectedIntensity}
              onGenerate={() => void simulator.handleGenerate()}
              onAnalyze={() => void simulator.analyzeImage()}
            />
          </SectionShell>

          {simulator.generateError ? (
            <p className="px-1 text-sm text-rose-600">
              {simulator.generateError}
            </p>
          ) : null}

          <SectionShell
            icon={<Sparkles className="h-4 w-4" />}
            title="Step 3. 결과 확인"
            description="원본/결과 비교 및 다운로드"
          >
            <ResultPanel
              previewUrl={simulator.previewUrl}
              generatedImageUrl={simulator.generatedImageUrl}
              isGenerating={simulator.isGenerating}
              isStoryDownloading={simulator.isStoryDownloading}
              usedPrompt={simulator.usedPrompt}
              latestReport={simulator.latestReport}
              onDownloadStory={() => void simulator.handleDownloadStory()}
              onDownloadReport={simulator.handleDownloadReport}
            />
          </SectionShell>
        </div>
      </div>
    </main>
  );
}
