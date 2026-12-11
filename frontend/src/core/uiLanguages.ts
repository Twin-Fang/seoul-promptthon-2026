/**
 * 화면 언어 단일 지점: 새 언어는 아래 목록에 한 줄만 추가 (코드·표시 이름·html lang·Intl 로캘)
 * 목록 순서가 언어 메뉴 순서
 */
export const UI_LANGUAGE_DEFINITIONS = [
  { code: "ko", nativeName: "한국어", htmlLang: "ko", intlLocale: "ko-KR" },
  { code: "en", nativeName: "English", htmlLang: "en", intlLocale: "en-US" },
  { code: "ja", nativeName: "日本語", htmlLang: "ja", intlLocale: "ja-JP" },
  { code: "zh-CN", nativeName: "简体中文", htmlLang: "zh-CN", intlLocale: "zh-CN" },
  { code: "zh-TW", nativeName: "繁體中文", htmlLang: "zh-TW", intlLocale: "zh-TW" },
  { code: "es", nativeName: "Español", htmlLang: "es", intlLocale: "es-ES" },
  { code: "fr", nativeName: "Français", htmlLang: "fr", intlLocale: "fr-FR" },
  { code: "de", nativeName: "Deutsch", htmlLang: "de", intlLocale: "de-DE" },
  { code: "ru", nativeName: "Русский", htmlLang: "ru", intlLocale: "ru-RU" },
] as const;

export type UiLanguage = (typeof UI_LANGUAGE_DEFINITIONS)[number]["code"];

export const UI_LANGUAGES: readonly UiLanguage[] = UI_LANGUAGE_DEFINITIONS.map((definition) => definition.code);

// 서버·첫 수화·모르는 언어의 기본 (한국어 브라우저만 ko)
export const DEFAULT_UI_LANGUAGE: UiLanguage = "en";

// 번체 중국어를 쓰는 지역·문자 표기 (그 밖의 zh 는 간체)
const TRADITIONAL_CHINESE_PATTERN = /^zh-(tw|hk|mo|hant)/;

export function isUiLanguage(value: unknown): value is UiLanguage {
  return UI_LANGUAGES.some((language) => language === value);
}

function toDefinition(uiLanguage: UiLanguage) {
  return UI_LANGUAGE_DEFINITIONS.find((definition) => definition.code === uiLanguage) ?? UI_LANGUAGE_DEFINITIONS[1];
}

/** 화면 언어 > 그 언어로 쓴 이름 (언어 메뉴) */
export function toNativeLanguageName(uiLanguage: UiLanguage): string {
  return toDefinition(uiLanguage).nativeName;
}

/** 화면 언어 > html lang 값 */
export function toHtmlLang(uiLanguage: UiLanguage): string {
  return toDefinition(uiLanguage).htmlLang;
}

/** 화면 언어 > Intl 로캘 (날짜·숫자 서식) */
export function toIntlLocale(uiLanguage: UiLanguage): string {
  return toDefinition(uiLanguage).intlLocale;
}

/** 브라우저 언어 태그 하나 > 화면 언어 (zh-TW·HK·MO·Hant > zh-TW, 그 밖의 zh > zh-CN), 지원하지 않으면 null */
export function toUiLanguageFromBrowserTag(browserTag: string): UiLanguage | null {
  const tag = browserTag.trim().toLowerCase().replaceAll("_", "-");
  if (tag.startsWith("zh")) {
    return TRADITIONAL_CHINESE_PATTERN.test(tag) ? "zh-TW" : "zh-CN";
  }
  const baseTag = tag.split("-")[0];
  return UI_LANGUAGES.find((language) => language.toLowerCase() === baseTag) ?? null;
}

/** 브라우저 선호 언어 목록(앞이 우선) > 화면 언어, 지원하는 언어가 없으면 en */
export function detectUiLanguage(browserTags: readonly string[]): UiLanguage {
  for (const browserTag of browserTags) {
    const uiLanguage = toUiLanguageFromBrowserTag(browserTag);
    if (uiLanguage) {
      return uiLanguage;
    }
  }
  return DEFAULT_UI_LANGUAGE;
}

/** 저장된 값 > 화면 언어, 모르는 값이면 브라우저 언어로 정함 */
export function resolveUiLanguage(storedValue: string | null, browserTags: readonly string[]): UiLanguage {
  return isUiLanguage(storedValue) ? storedValue : detectUiLanguage(browserTags);
}
