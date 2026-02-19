import type { ProcedureCategoryId } from "./constants";

export type LiteSimulationReport = {
  reportVersion: "consult-pdf-v1";
  generatedAt: string;
  procedure: {
    id: ProcedureCategoryId;
    label: string;
    intensityLabel: string;
    targetDescription: string;
  };
  consultationGuide: {
    summary: string;
    clinicMessage: string;
    checklist: string[];
  };
  disclaimer: string;
};
