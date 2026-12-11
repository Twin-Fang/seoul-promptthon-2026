/**
 * 장소 분류 코드 표시 이름 단일 지점 (재단 category_group 5종 + 화면 세분류)
 */
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { categoryNameByCodeByTranslatedLanguage } from "@/i18n/featureCategoryMessages";

// 분류 코드 > 한국어 이름 (재단 5종은 백엔드 KoreanCodeLabels 와 같은 값, 나머지는 화면 세분류)
const koreanCategoryNameByCode: Record<string, string> = {
  attraction: "명소",
  restaurant: "음식점",
  cafe: "카페",
  bar: "술집",
  market: "전통시장",
  shopping: "쇼핑",
  heritage: "역사·궁궐",
  culture: "전시·공연",
  nature: "공원·자연",
  view: "전망·야경",
  street: "골목·거리",
  accommodation: "숙소",
  festival: "축제·행사",
  activity: "체험·놀이",
  place: "장소",
};

// 분류 코드 > 영어 이름
const englishCategoryNameByCode: Record<string, string> = {
  attraction: "Attraction",
  restaurant: "Restaurant",
  cafe: "Cafe",
  bar: "Bar",
  market: "Market",
  shopping: "Shopping",
  heritage: "Heritage",
  culture: "Culture",
  nature: "Nature",
  view: "View",
  street: "Street",
  accommodation: "Stay",
  festival: "Festival",
  activity: "Activity",
  place: "Place",
};

const categoryNameByCodeByLanguage: Record<
  UiLanguage,
  Record<string, string>
> = {
  ...categoryNameByCodeByTranslatedLanguage,
  ko: koreanCategoryNameByCode,
  en: englishCategoryNameByCode,
};

/** 분류 코드 > 화면 언어의 이름, 모르는 코드는 코드 그대로 */
export function toCategoryName(
  categoryCode: string,
  uiLanguage: UiLanguage,
): string {
  return (
    categoryNameByCodeByLanguage[uiLanguage][categoryCode.toLowerCase()] ??
    categoryCode
  );
}

/** 지역 응답에는 분류 코드와 한국어 이름이 모두 올 수 있어 기존 표시 이름도 인식한다. */
export function toKoreanCategoryCode(category: string): string {
  const normalized = category.trim().toLowerCase();
  return Object.keys(koreanCategoryNameByCode).find(
    (code) => code === normalized || koreanCategoryNameByCode[code] === normalized,
  ) ?? normalized;
}
