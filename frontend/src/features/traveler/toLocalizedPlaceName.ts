import { containsHangul } from "../../core/hasKoreanOfficialText.ts";
import type { UiLanguage } from "@/core/uiLanguages";

interface LocalizableNamedPlace {
  displayName: string;
  official?: { extras?: { titles?: Array<{ language: string; title: string }> | null } | null } | null;
}

/** 장소 > 화면 언어 제목 (공식 정보의 화면 언어 제목 > 서버가 규칙(화면 언어 > 번역 > 영어 > 한국어)으로 고른 저장된 이름, 한국어 화면이 아니면 한글 제목은 쓰지 않음) */
export function toLocalizedPlaceName(place: LocalizableNamedPlace, uiLanguage: UiLanguage): string {
  const screenLanguageTitle = place.official?.extras?.titles
    ?.find((titleEntry) => titleEntry.language === uiLanguage)
    ?.title.trim();
  const isUsableTitle = !!screenLanguageTitle && (uiLanguage === "ko" || !containsHangul(screenLanguageTitle));
  return isUsableTitle ? screenLanguageTitle : place.displayName;
}
