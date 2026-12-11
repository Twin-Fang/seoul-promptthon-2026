// 머리줄 메뉴 순서 (시안 88:6093)
export const RESULT_SECTION_IDS = [
  "now", "visit", "food", "events", "directions", "safety", "programs", "shorts",
] as const;

export type ResultSectionId = (typeof RESULT_SECTION_IDS)[number];

/** 구역의 문서 앵커 ID */
export const toResultAnchorId = (sectionId: ResultSectionId) => `result-${sectionId}`;
