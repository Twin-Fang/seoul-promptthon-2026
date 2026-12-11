// 머리줄 메뉴 순서 (프로그램·다른 쇼츠는 데이터가 없어 항상 비활성)
export const RESULT_SECTION_IDS = [
  "now", "visit", "food", "events", "directions", "safety", "programs", "shorts",
] as const;

export type ResultSectionId = (typeof RESULT_SECTION_IDS)[number];

/** 구역의 문서 앵커 ID */
export const toResultAnchorId = (sectionId: ResultSectionId) => `result-${sectionId}`;
