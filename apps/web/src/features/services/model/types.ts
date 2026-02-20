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
  facialSymmetry?: {
    score: number;
    grade: "우수" | "양호" | "보통" | "주의";
    overview: string;
    findings: string[];
    recommendation: string;
  };
  disclaimer: string;
};
