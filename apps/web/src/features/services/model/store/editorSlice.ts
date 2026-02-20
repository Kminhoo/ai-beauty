import type { StateCreator } from "zustand";
import { INITIAL_INTENSITY_BY_CATEGORY, PROCEDURE_CATEGORIES } from "../constants";
import type { SimulatorEditorSlice, SimulatorStoreState } from "./types";

export const createEditorSlice: StateCreator<
  SimulatorStoreState,
  [],
  [],
  SimulatorEditorSlice
> = (set) => ({
  ownerUserId: null,
  selectedCategory: PROCEDURE_CATEGORIES[0].id,
  intensityByCategory: INITIAL_INTENSITY_BY_CATEGORY,
  imageDataUrl: null,
  fileName: null,
  hasFace: false,
  procedurePoints: {},
  analysisError: null,
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setIntensityByCategory: (category, value) =>
    set((state) => ({
      intensityByCategory: {
        ...state.intensityByCategory,
        [category]: Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)),
      },
    })),
  setUploadedImage: ({ imageDataUrl, fileName }) =>
    set({
      imageDataUrl,
      fileName,
      hasFace: false,
      procedurePoints: {},
      analysisError: null,
      generatedImageUrl: null,
      usedPrompt: "",
      latestReport: null,
      generateError: null,
    }),
  clearUploadedImage: () =>
    set({
      imageDataUrl: null,
      fileName: null,
      hasFace: false,
      procedurePoints: {},
      analysisError: null,
      generatedImageUrl: null,
      usedPrompt: "",
      latestReport: null,
      generateError: null,
    }),
  setOwnerUserId: (ownerUserId) => set({ ownerUserId }),
  setHasFace: (hasFace) => set({ hasFace }),
  setProcedurePoints: (procedurePoints) => set({ procedurePoints }),
  setAnalysisError: (analysisError) => set({ analysisError }),
});
