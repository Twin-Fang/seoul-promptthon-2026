import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 머리줄 아이콘 이름 (보조 기술용) */
export const headerMessages: Record<UiLanguage, { languageLabel: string; likesLabel: string }> = {
  en: { languageLabel: "Language", likesLabel: "Liked places" },
  ko: { languageLabel: "언어 선택", likesLabel: "좋아요한 장소" },
  ja: { languageLabel: "言語", likesLabel: "お気に入りの場所" },
  "zh-CN": { languageLabel: "语言", likesLabel: "喜欢的地点" },
  "zh-TW": { languageLabel: "語言", likesLabel: "喜歡的地點" },
  es: { languageLabel: "Idioma", likesLabel: "Lugares favoritos" },
  fr: { languageLabel: "Langue", likesLabel: "Lieux aimés" },
  de: { languageLabel: "Sprache", likesLabel: "Gemerkte Orte" },
  ru: { languageLabel: "Язык", likesLabel: "Избранные места" },
};
