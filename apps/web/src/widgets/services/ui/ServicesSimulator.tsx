"use client";

import { Camera, Sparkles, Wand2 } from "lucide-react";
import { UploadPanel } from "@/features/services/ui/UploadPanel";
import { ProcedurePanel } from "@/features/services/ui/ProcedurePanel";
import { ResultPanel } from "@/features/services/ui/ResultPanel";
import { useServicesSimulator } from "@/features/services/model/useServicesSimulator";
import { StepSection, WorkflowPage } from "@/widgets/shared/ui/WorkflowShell";

export function ServicesSimulator() {
  const simulator = useServicesSimulator();

  return (
    <WorkflowPage
      title="AI Beauty Simulator"
      description="사진 업로드, 시술 선택, 강도 조절, 결과 확인까지 한 번에 진행합니다."
    >
          <StepSection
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
          </StepSection>

          <StepSection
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
          </StepSection>

          {simulator.generateError ? (
            <p className="px-1 text-sm text-rose-600">
              {simulator.generateError}
            </p>
          ) : null}

          <StepSection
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
              onPreviewReport={simulator.handlePreviewReport}
            />
          </StepSection>
    </WorkflowPage>
  );
}
