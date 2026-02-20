"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createEditorSlice } from "./editorSlice";
import { createResultSlice } from "./resultSlice";
import type { SimulatorStoreState } from "./types";

export const useServicesSimulatorStore = create<SimulatorStoreState>()(
  persist(
    (...args) => ({
      ...createEditorSlice(...args),
      ...createResultSlice(...args),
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
