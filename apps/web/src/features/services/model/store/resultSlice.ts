import type { StateCreator } from "zustand";
import type { SimulatorResultSlice, SimulatorStoreState } from "./types";

export const createResultSlice: StateCreator<
  SimulatorStoreState,
  [],
  [],
  SimulatorResultSlice
> = (set) => ({
  generatedImageUrl: null,
  usedPrompt: "",
  latestReport: null,
  generateError: null,
  isGenerating: false,
  isStoryDownloading: false,
  setGeneratedResult: ({ generatedImageUrl, usedPrompt, latestReport }) =>
    set({
      generatedImageUrl,
      usedPrompt,
      latestReport,
      generateError: null,
    }),
  clearGeneratedResult: () =>
    set({
      generatedImageUrl: null,
      usedPrompt: "",
      latestReport: null,
      generateError: null,
    }),
  setGenerateError: (generateError) => set({ generateError }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setIsStoryDownloading: (isStoryDownloading) => set({ isStoryDownloading }),
});
