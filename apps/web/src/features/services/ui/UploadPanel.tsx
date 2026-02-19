import type { ChangeEvent, RefObject } from "react";
import Image, { type ImageLoader } from "next/image";
import { Badge, Card, CardContent } from "@ai-avatar/ui";

const passthroughLoader: ImageLoader = ({ src }) => src;

type UploadPanelProps = {
  previewUrl: string | null;
  fileName: string | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isAnalyzerReady: boolean;
  isAnalyzing: boolean;
  hasFace: boolean;
  analysisError: string | null;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onClearFile: () => void;
  onAnalyze: () => void;
  onImageLoad: (image: HTMLImageElement) => void;
};

export function UploadPanel({
  previewUrl,
  fileName,
  canvasRef,
  isAnalyzerReady,
  isAnalyzing,
  hasFace,
  analysisError,
  onFileChange,
  onClearFile,
  onAnalyze,
  onImageLoad,
}: UploadPanelProps) {
  const statusLabel = !isAnalyzerReady
    ? "모델 로딩 중"
    : isAnalyzing
      ? "얼굴 분석 중"
      : hasFace
        ? "분석 완료"
        : "얼굴 인식 대기";

  return (
    <Card className="glass-card rounded-[1.4rem]">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <label htmlFor="face-image" className="block cursor-pointer">
          {!previewUrl ? (
            <div className="glass-pane flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300/80 px-6 text-center">
              <p className="text-base font-semibold text-slate-900">
                얼굴 사진 업로드
              </p>
              <p className="mt-1 text-sm text-slate-500">JPG · PNG · WEBP</p>
              <span className="mt-4 rounded-full bg-slate-900 px-4 py-1.5 text-sm font-medium text-white">
                파일 선택
              </span>
            </div>
          ) : (
            <div className="glass-pane relative h-[360px] overflow-hidden rounded-3xl">
              <Image
                loader={passthroughLoader}
                unoptimized
                src={previewUrl}
                alt="업로드 얼굴 미리보기"
                fill
                sizes="(max-width: 768px) 100vw, 760px"
                className="object-contain"
                onLoad={(event) => {
                  onImageLoad(event.currentTarget as HTMLImageElement);
                  onAnalyze();
                }}
              />
              <canvas
                ref={canvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
            </div>
          )}
        </label>
        <input
          id="face-image"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileChange}
        />

        <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-sm text-slate-600">
            {fileName ?? "선택된 파일 없음"}
          </div>
          {fileName ? (
            <button
              className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50"
              onClick={onClearFile}
              type="button"
            >
              파일 제거
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="bg-slate-100 text-slate-700">
            {statusLabel}
          </Badge>
          {analysisError ? (
            <span className="text-sm text-slate-700">{analysisError}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
