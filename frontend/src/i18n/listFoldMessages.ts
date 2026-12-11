import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 목록 펼치기·접기 버튼 이름 (보조 기술용) */
export const listFoldMessages: Record<UiLanguage, { expandLabel: string; collapseLabel: string }> = {
  en: { expandLabel: "Show more", collapseLabel: "Show less" },
  ko: { expandLabel: "더 보기", collapseLabel: "접기" },
};
