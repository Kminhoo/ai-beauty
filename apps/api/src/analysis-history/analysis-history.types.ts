export type AnalysisFeatureInput =
  | "SIMULATE"
  | "RECOVERY_CHECK"
  | "SKIN_INGREDIENT"
  | "PRODUCT_MATCH";

export type CreateAnalysisHistoryBody = {
  userId: string;
  feature: AnalysisFeatureInput;
  title: string;
  summary?: string;
  meta?: unknown;
};

