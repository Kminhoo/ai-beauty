import { useState } from "react";
import Image, { type ImageLoader } from "next/image";
import { Badge, Card, CardContent, Button } from "@ai-avatar/ui";
import type { LiteSimulationReport } from "../model/types";

const passthroughLoader: ImageLoader = ({ src }) => src;

type ResultPanelProps = {
  previewUrl: string | null;
  generatedImageUrl: string | null;
  isGenerating: boolean;
  isStoryDownloading: boolean;
  usedPrompt: string;
  latestReport: LiteSimulationReport | null;
  onDownloadStory: () => void;
  onDownloadReport: () => void;
  onPreviewReport: () => void;
};

export function ResultPanel({
  previewUrl,
  generatedImageUrl,
  isGenerating,
  isStoryDownloading,
  usedPrompt,
  latestReport,
  onDownloadStory,
  onDownloadReport,
  onPreviewReport,
}: ResultPanelProps) {
  const [view, setView] = useState<"before" | "after">("before");
  if (!previewUrl) return null;

  const activeSrc =
    view === "before" || !generatedImageUrl ? previewUrl : generatedImageUrl;

  return (
    <Card className="glass-card rounded-[1.4rem]">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1">
            <Button
              type="button"
              onClick={() => setView("before")}
              variant="outline"
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${view === "before" ? "bg-slate-900 text-white shadow-[0_10px_20px_-12px_rgba(15,23,42,0.8)]" : "text-slate-700 hover:bg-slate-100"}`}
            >
              원본
            </Button>
            <Button
              type="button"
              onClick={() => setView("after")}
              variant="outline"
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${view === "after" ? "bg-slate-900 text-white shadow-[0_10px_20px_-12px_rgba(15,23,42,0.8)]" : "text-slate-700 hover:bg-slate-100"}`}
            >
              결과
            </Button>
          </div>
          <Badge
            variant="outline"
            className="shrink-0 px-3 py-1.5 text-[11px] leading-[1.25] border-slate-200 bg-white/80 text-slate-700"
          >
            Preview
          </Badge>
        </div>

        <div className="glass-pane relative h-[360px] overflow-hidden rounded-3xl bg-slate-100/70">
          <Image
            loader={passthroughLoader}
            unoptimized
            src={activeSrc}
            alt="결과 프리뷰"
            fill
            sizes="(max-width: 768px) 100vw, 760px"
            className="object-cover"
          />

          {isGenerating ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/35 text-white backdrop-blur-[2px]">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              <p className="text-sm font-medium">AI가 결과를 생성 중입니다...</p>
            </div>
          ) : null}
        </div>

        {generatedImageUrl ? (
          <div className="grid gap-2 sm:grid-cols-4">
            <a href={generatedImageUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50">
              URL 열기
            </a>
            <a
              href={generatedImageUrl}
              download={`auralab-result-${Date.now()}.png`}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              이미지 저장
            </a>
            <Button type="button" onClick={onDownloadStory} disabled={isStoryDownloading} className="h-10 rounded-xl bg-slate-900 text-xs text-white hover:bg-slate-800">
              {isStoryDownloading ? "스토리 저장 중" : "스토리 규격 저장"}
            </Button>
            <Button
              type="button"
              onClick={onDownloadReport}
              disabled={!latestReport}
              className="h-10 rounded-xl bg-slate-800 text-xs text-white hover:bg-slate-700"
            >
              상담용 PDF 저장
            </Button>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              onClick={onPreviewReport}
              className="h-10 rounded-xl bg-slate-800 text-xs text-white hover:bg-slate-700"
            >
              샘플 상담용 PDF 미리보기
            </Button>
            <p className="inline-flex items-center rounded-xl border border-slate-200 bg-white/80 px-3 text-xs text-slate-600">
              API 호출 없이 현재 분석 데이터로 문서 형식을 미리 확인합니다.
            </p>
          </div>
        )}

        {generatedImageUrl ? <p className="text-xs text-slate-500">인스타그램 스토리 1080x1920(9:16) 저장 지원</p> : null}
        {generatedImageUrl ? <p className="text-xs text-slate-500">AI 결과 생성 후에만 상담용 PDF를 저장할 수 있습니다. (인쇄 창에서 PDF로 저장)</p> : null}
        {usedPrompt ? <p className="line-clamp-2 text-xs text-slate-500">Prompt: {usedPrompt}</p> : null}
      </CardContent>
    </Card>
  );
}
