import type { UiLanguage } from "@/core/uiLanguages";

interface LocalizableNamedPlace {
  displayName: string;
  official?: { extras?: { titles?: Array<{ language: string; title: string }> | null } | null } | null;
}

/** 장소 > 화면 언어 제목 (공식 정보에 화면 언어 제목이 있으면 그것, 없으면 저장된 이름) */
export function toLocalizedPlaceName(place: LocalizableNamedPlace, uiLanguage: UiLanguage): string {
  const screenLanguageTitle = place.official?.extras?.titles
    ?.find((titleEntry) => titleEntry.language === uiLanguage)
    ?.title.trim();
  return screenLanguageTitle || place.displayName;
}
