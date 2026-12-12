import type { UiLanguage } from "@/api/seoulitApiTypes";

/** "AI 번역" 표식 문구 (AiBadge 이름): AI 가 번역한 값이 있는 장소 페이지·결과 카드에 하나만 */
export const aiTranslationLabelByLanguage: Record<UiLanguage, string> = {
  ko: "AI 번역",
  en: "AI translation",
  ja: "AI翻訳",
  "zh-CN": "AI翻译",
  "zh-TW": "AI翻譯",
  es: "Traducción con IA",
  fr: "Traduction par IA",
  de: "KI-Übersetzung",
  ru: "Перевод ИИ",
};
