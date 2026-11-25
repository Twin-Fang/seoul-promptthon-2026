/**
 * 장소 분류 코드 표시 이름 단일 지점 (재단 category_group 5종)
 */
import type { UiLanguage } from "@/api/seoulitApiTypes";

// 분류 코드 > 한국어 이름 (백엔드 KoreanCodeLabels 와 같은 값)
const koreanCategoryNameByCode: Record<string, string> = {
  attraction: "명소",
  restaurant: "음식점",
  shopping: "쇼핑",
  festival: "축제·행사",
  accommodation: "숙소",
};

// 분류 코드 > 영어 이름
const englishCategoryNameByCode: Record<string, string> = {
  attraction: "Attraction",
  restaurant: "Restaurant",
  shopping: "Shopping",
  festival: "Festival",
  accommodation: "Accommodation",
};

const categoryNameByCodeByLanguage: Record<
  UiLanguage,
  Record<string, string>
> = {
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
