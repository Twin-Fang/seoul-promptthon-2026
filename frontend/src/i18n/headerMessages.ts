import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 머리줄 아이콘 이름 (보조 기술용) */
export const headerMessages: Record<UiLanguage, { languageLabel: string; likesLabel: string }> = {
  en: { languageLabel: "Language", likesLabel: "Liked places" },
  ko: { languageLabel: "언어 선택", likesLabel: "좋아요한 장소" },
};
