import type { NormalizedLandmark } from "@mediapipe/face_mesh";

export const PROCEDURE_CATEGORIES = [
  { id: "botox", group: "시술", name: "보톡스", description: "표정 주름 완화 중심 시뮬레이션" },
  { id: "filler", group: "시술", name: "필러", description: "볼륨 개선 중심 시뮬레이션" },
  { id: "lifting", group: "시술", name: "리프팅", description: "탄력/라인 개선 중심 시뮬레이션" },
  { id: "skin", group: "시술", name: "스킨부스터", description: "피부결/톤 개선 중심 시뮬레이션" },
  { id: "under_eye_filler", group: "시술", name: "눈밑 필러", description: "눈밑 꺼짐 완화 및 피로 인상 개선" },
  { id: "lip_plump", group: "시술", name: "입술 볼륨", description: "입술 라인/볼륨의 자연스러운 보강" },
  { id: "nose_bridge_filler", group: "시술", name: "코 필러", description: "코 라인 보정 및 입체감 보강" },
  { id: "double_eyelid", group: "성형", name: "쌍꺼풀", description: "눈매 또렷함과 라인 개선 시뮬레이션" },
  { id: "rhinoplasty", group: "성형", name: "코 성형", description: "콧대/코끝 라인 정교 보정 시뮬레이션" },
  { id: "jaw_contouring", group: "성형", name: "윤곽(턱선)", description: "하악 라인 및 브이라인 컨투어 개선" },
  { id: "chin_augmentation", group: "성형", name: "턱끝 성형", description: "턱끝 길이/밸런스 개선 시뮬레이션" },
  { id: "lip_lift", group: "성형", name: "인중/입술 리프트", description: "인중 길이 및 입술 노출 비율 개선" },
] as const;

export type ProcedureCategory = (typeof PROCEDURE_CATEGORIES)[number];
export type ProcedureCategoryId = ProcedureCategory["id"];

export const POINT_INDEX = {
  foreheadCenter: 10,
  glabella: 9,
  leftEyeOuter: 33,
  rightEyeOuter: 263,
  noseTip: 1,
  leftCheek: 234,
  rightCheek: 454,
  upperLipCenter: 13,
  lowerLipCenter: 14,
  chin: 152,
  leftJaw: 172,
  rightJaw: 397,
  leftTemple: 127,
  rightTemple: 356,
} as const;

export type PointKey = keyof typeof POINT_INDEX;

export type ProcedurePoint = {
  x: number;
  y: number;
  nx: number;
  ny: number;
};

export type ProcedurePoints = Record<string, ProcedurePoint>;

export type MaskPoint = {
  key: PointKey;
  nx: number;
  ny: number;
};

export const CATEGORY_POINT_KEYS: Record<ProcedureCategoryId, PointKey[]> = {
  botox: ["foreheadCenter", "glabella", "leftEyeOuter", "rightEyeOuter"],
  filler: ["leftCheek", "rightCheek", "upperLipCenter", "lowerLipCenter"],
  lifting: ["leftTemple", "rightTemple", "leftJaw", "rightJaw", "chin"],
  skin: ["foreheadCenter", "noseTip", "leftCheek", "rightCheek", "chin"],
  under_eye_filler: ["leftEyeOuter", "rightEyeOuter", "leftCheek", "rightCheek"],
  lip_plump: ["upperLipCenter", "lowerLipCenter", "leftCheek", "rightCheek"],
  nose_bridge_filler: ["noseTip", "glabella", "foreheadCenter"],
  double_eyelid: ["leftEyeOuter", "rightEyeOuter", "glabella"],
  rhinoplasty: ["noseTip", "glabella", "foreheadCenter"],
  jaw_contouring: ["leftJaw", "rightJaw", "chin", "leftTemple", "rightTemple"],
  chin_augmentation: ["chin", "leftJaw", "rightJaw"],
  lip_lift: ["upperLipCenter", "lowerLipCenter", "noseTip"],
};

export const INITIAL_INTENSITY_BY_CATEGORY: Record<ProcedureCategoryId, number> = {
  botox: 50,
  filler: 50,
  lifting: 50,
  skin: 50,
  under_eye_filler: 50,
  lip_plump: 50,
  nose_bridge_filler: 50,
  double_eyelid: 50,
  rhinoplasty: 50,
  jaw_contouring: 50,
  chin_augmentation: 50,
  lip_lift: 50,
};

export function extractProcedurePoints(
  landmarks: NormalizedLandmark[],
  width: number,
  height: number
): ProcedurePoints {
  const entries = Object.entries(POINT_INDEX).map(([key, index]) => {
    const landmark = landmarks[index];
    if (!landmark) return [key, { x: 0, y: 0, nx: 0, ny: 0 }] as const;
    return [
      key,
      {
        x: Math.round(landmark.x * width),
        y: Math.round(landmark.y * height),
        nx: Number(landmark.x.toFixed(6)),
        ny: Number(landmark.y.toFixed(6)),
      },
    ] as const;
  });

  return Object.fromEntries(entries);
}
