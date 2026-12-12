import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 번역이 준비되기 전이거나 실패해 한국어로 남은 글이 있을 때 붙이는 안내 (한국어 화면은 쓰지 않음) */
export const koreanOriginalNoteByLanguage: Record<UiLanguage, string> = {
  ko: "한국어 원문",
  en: "Original text in Korean",
  ja: "韓国語の原文",
  "zh-CN": "韩语原文",
  "zh-TW": "韓語原文",
  es: "Texto original en coreano",
  fr: "Texte original en coréen",
  de: "Originaltext auf Koreanisch",
  ru: "Оригинал на корейском",
};
