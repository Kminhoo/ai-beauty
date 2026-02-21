"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { INITIAL_INTENSITY_BY_CATEGORY, PROCEDURE_CATEGORIES } from "../constants";
import { createEditorSlice } from "./editorSlice";
import { createResultSlice } from "./resultSlice";
import type { SimulatorStoreState } from "./types";

const baseState = {
  ownerUserId: null,
  selectedCategory: PROCEDURE_CATEGORIES[0].id,
  intensityByCategory: INITIAL_INTENSITY_BY_CATEGORY,
  imageDataUrl: null,
  fileName: null,
  hasFace: false,
  procedurePoints: {},
  analysisError: null,
  generatedImageUrl: null,
  usedPrompt: "",
  latestReport: null,
  generateError: null,
  isGenerating: false,
  isStoryDownloading: false,
} as const;

export const useServicesSimulatorStore = create<SimulatorStoreState>()(
  persist(
    (set, ...args) => ({
      ...createEditorSlice(set, ...args),
      ...createResultSlice(set, ...args),
      resetAll: () => set(baseState),
    }),
    {
      name: "services-simulator-store-v1",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        ownerUserId: state.ownerUserId,
        selectedCategory: state.selectedCategory,
        intensityByCategory: state.intensityByCategory,
        imageDataUrl: state.imageDataUrl,
        fileName: state.fileName,
        hasFace: state.hasFace,
        procedurePoints: state.procedurePoints,
        generatedImageUrl: state.generatedImageUrl,
        usedPrompt: state.usedPrompt,
        latestReport: state.latestReport,
      }),
    },
  ),
);
