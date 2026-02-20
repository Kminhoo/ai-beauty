import { useMemo, useState } from "react";
import { Badge, Button, Card, CardContent, Input } from "@ai-avatar/ui";
import type {
  ProcedureCategory,
  ProcedureCategoryId,
} from "../model/constants";

type ProcedurePanelProps = {
  procedures: readonly ProcedureCategory[];
  selectedCategory: ProcedureCategoryId;
  selectedLabel: string;
  selectedIntensity: number;
  hasImage: boolean;
  isAnalyzerReady: boolean;
  hasFace: boolean;
  isGenerating: boolean;
  isAnalyzing: boolean;
  onSelectCategory: (category: ProcedureCategoryId) => void;
  onChangeIntensity: (value: number) => void;
  onGenerate: () => void;
  onAnalyze: () => void;
};

export function ProcedurePanel({
  procedures,
  selectedCategory,
  selectedLabel,
  selectedIntensity,
  hasImage,
  isAnalyzerReady,
  hasFace,
  isGenerating,
  isAnalyzing,
  onSelectCategory,
  onChangeIntensity,
  onGenerate,
  onAnalyze,
}: ProcedurePanelProps) {
  const [tab, setTab] = useState<"시술" | "성형">("시술");
  const items = useMemo(
    () => procedures.filter((item) => item.group === tab),
    [procedures, tab],
  );
  const selected = procedures.find((item) => item.id === selectedCategory);

  return (
    <Card className="glass-card rounded-[1.4rem]">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1">
          {(["시술", "성형"] as const).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTab(name)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${tab === name ? "bg-slate-900 text-white shadow-[0_10px_20px_-12px_rgba(15,23,42,0.8)]" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item) => {
            const active = item.id === selectedCategory;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(item.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${active ? "border-slate-900 bg-gradient-to-br from-slate-900 to-slate-800 ring-2 ring-slate-700/65 shadow-[0_18px_34px_-18px_rgba(15,23,42,0.82)]" : "glass-pane border-slate-200/80 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-24px_rgba(15,23,42,0.5)]"}`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className={`text-base font-semibold ${active ? "text-slate-50" : "text-slate-900"}`}>
                    {item.name}
                  </p>
                  {active ? (
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-slate-50">
                      선택됨
                    </span>
                  ) : null}
                </div>
                <p className={`mt-1.5 text-xs ${active ? "text-slate-200" : "text-slate-500"}`}>
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="glass-pane rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
              {selected?.name ?? selectedLabel} 강도
            </p>
            <Badge
              variant="outline"
              className="min-w-[2.5rem] justify-center border-slate-200 bg-white/80 text-slate-700"
            >
              {selectedIntensity}
            </Badge>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_88px] sm:items-center">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={selectedIntensity}
              onChange={(event) =>
                onChangeIntensity(Number(event.target.value))
              }
              className="w-full accent-slate-700"
            />
            <Input
              type="number"
              min={0}
              max={100}
              step={1}
              value={selectedIntensity}
              onChange={(event) =>
                onChangeIntensity(Number(event.target.value))
              }
              className="border-slate-200 bg-white/90"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Button
            disabled={!hasImage || !isAnalyzerReady || !hasFace || isGenerating}
            onClick={onGenerate}
            className="h-11 rounded-xl bg-slate-900 text-base text-white hover:bg-slate-800"
          >
            {isGenerating ? "생성 중..." : "AI 시뮬레이션 생성"}
          </Button>
          <Button
            variant="outline"
            disabled={!hasImage || isAnalyzing}
            onClick={onAnalyze}
            className="h-10 rounded-xl border-slate-200 bg-white/85 text-slate-800 hover:bg-white"
          >
            랜드마크 재분석
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
