import { toCategoryName } from "@/core/categoryLabels";

// 분류가 없는 장소의 표시 이름
const UNKNOWN_CATEGORY_LABEL = "기타";

/** 분류 코드(attraction) > 한국어 표시 이름(명소), 이미 한국어거나 모르는 값은 그대로 */
export function toAreaCategoryLabel(categoryCode: string | null): string {
  return categoryCode === null ? UNKNOWN_CATEGORY_LABEL : toCategoryName(categoryCode, "ko");
}
