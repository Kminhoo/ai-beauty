import { INITIAL_INTENSITY_BY_CATEGORY } from "../constants";
import type { ProcedureCategoryId, ProcedurePoints } from "../constants";
import type { LiteSimulationReport } from "../types";

export type IntensityByCategory = typeof INITIAL_INTENSITY_BY_CATEGORY;

export type SimulatorEditorSlice = {
  ownerUserId: string | null;
  selectedCategory: ProcedureCategoryId;
  intensityByCategory: IntensityByCategory;
  imageDataUrl: string | null;
  fileName: string | null;
  hasFace: boolean;
  procedurePoints: ProcedurePoints;
  analysisError: string | null;
  setSelectedCategory: (category: ProcedureCategoryId) => void;
  setIntensityByCategory: (category: ProcedureCategoryId, value: number) => void;
  setUploadedImage: (payload: { imageDataUrl: string; fileName: string }) => void;
  clearUploadedImage: () => void;
  setOwnerUserId: (ownerUserId: string | null) => void;
  setHasFace: (hasFace: boolean) => void;
  setProcedurePoints: (points: ProcedurePoints) => void;
  setAnalysisError: (error: string | null) => void;
};

export type SimulatorResultSlice = {
  generatedImageUrl: string | null;
  usedPrompt: string;
  latestReport: LiteSimulationReport | null;
  generateError: string | null;
  isGenerating: boolean;
  isStoryDownloading: boolean;
  setGeneratedResult: (payload: {
    generatedImageUrl: string;
    usedPrompt: string;
    latestReport: LiteSimulationReport;
  }) => void;
  clearGeneratedResult: () => void;
  setGenerateError: (error: string | null) => void;
  setIsGenerating: (value: boolean) => void;
  setIsStoryDownloading: (value: boolean) => void;
};

export type SimulatorStoreState = SimulatorEditorSlice &
  SimulatorResultSlice & {
    resetAll: () => void;
  };
