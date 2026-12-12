/**
 * 언어 코드 표시 이름 단일 지점 (재단 언어판 9개 + 수집 영상에서 나오는 언어)
 */
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { unspecifiedLanguageNameByTranslatedLanguage } from "@/i18n/featureCategoryMessages";
import { toIntlLocale } from "./uiLanguages";

// 언어 공백 계산 기준 언어판 9개
export const officialLanguageEditionCodes = [
  "ko",
  "en",
  "ja",
  "zh-CN",
  "zh-TW",
  "ru",
  "es",
  "fr",
  "de",
];

// 언어 코드 > 한국어 이름
const koreanLanguageNameByCode: Record<string, string> = {
  ko: "한국어",
  en: "영어",
  ja: "일본어",
  zh: "중국어",
  "zh-CN": "중국어 간체",
  "zh-TW": "중국어 번체",
  ru: "러시아어",
  ms: "말레이어",
  hi: "힌디어",
  id: "인도네시아어",
  th: "태국어",
  vi: "베트남어",
  es: "스페인어",
  fr: "프랑스어",
  de: "독일어",
  pt: "포르투갈어",
  ar: "아랍어",
  tl: "타갈로그어",
  other: "기타",
  unknown: "언어 미상",
};

// 언어 코드 > 영어 이름
const englishLanguageNameByCode: Record<string, string> = {
  ko: "Korean",
  en: "English",
  ja: "Japanese",
  zh: "Chinese",
  "zh-CN": "Chinese (Simplified)",
  "zh-TW": "Chinese (Traditional)",
  ru: "Russian",
  ms: "Malay",
  hi: "Hindi",
  id: "Indonesian",
  th: "Thai",
  vi: "Vietnamese",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  ar: "Arabic",
  tl: "Tagalog",
  other: "Other",
  unknown: "Unknown",
};

// 언어가 아닌 ISO 특수 코드 (서버 ContentLanguageCodes 와 같은 목록: zxx 언어 없음, und 판별 불가, mis 미분류, mul 여러 언어, zx 는 zxx 를 자른 값)
const nonLanguageCodes = new Set(["zx", "zxx", "und", "mis", "mul"]);

// 특수 코드는 "other"(기타)로 모음, 나머지는 그대로
function groupNonLanguageCode(languageCode: string): string {
  return nonLanguageCodes.has(languageCode.toLowerCase()) ? "other" : languageCode;
}

/** 언어 코드 > 한국어 이름, 모르는 코드는 코드 그대로 (zxx·und 같은 특수 코드는 기타) */
export function toKoreanLanguageName(rawLanguageCode: string): string {
  const languageCode = groupNonLanguageCode(rawLanguageCode);
  return (
    koreanLanguageNameByCode[languageCode] ??
    koreanLanguageNameByCode[normalizeLanguageCode(languageCode)] ??
    languageCode
  );
}

// "OTHER", "zh-cn" 처럼 대소문자가 다른 코드도 같은 이름으로 (zh-CN 은 표 표기 그대로 찾고, 없으면 소문자)
function normalizeLanguageCode(languageCode: string): string {
  const [baseCode, regionCode] = languageCode.split("-");
  return regionCode === undefined
    ? baseCode.toLowerCase()
    : `${baseCode.toLowerCase()}-${regionCode.toUpperCase()}`;
}

/** 언어 코드 > 영어 이름, 모르는 코드는 코드 그대로 (특수 코드는 Other) */
export function toEnglishLanguageName(rawLanguageCode: string): string {
  const languageCode = groupNonLanguageCode(rawLanguageCode);
  return (
    englishLanguageNameByCode[languageCode] ??
    englishLanguageNameByCode[normalizeLanguageCode(languageCode)] ??
    languageCode
  );
}

/** 언어 코드 > 화면 언어의 이름 (한국어·영어는 위 표, 그 밖의 화면 언어는 Intl 언어 이름, 모르는 코드는 코드 그대로) */
export function toLanguageName(
  rawLanguageCode: string,
  uiLanguage: UiLanguage,
): string {
  const languageCode = groupNonLanguageCode(rawLanguageCode);
  if (uiLanguage === "ko") {
    return toKoreanLanguageName(languageCode);
  }
  if (uiLanguage === "en") {
    return toEnglishLanguageName(languageCode);
  }
  if (languageCode === "other" || languageCode === "unknown") {
    return unspecifiedLanguageNameByTranslatedLanguage[uiLanguage][languageCode];
  }
  try {
    return (
      new Intl.DisplayNames([toIntlLocale(uiLanguage)], { type: "language" }).of(languageCode) ??
      languageCode
    );
  } catch {
    return languageCode;
  }
}
