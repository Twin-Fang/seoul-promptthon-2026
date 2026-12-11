import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import type { IconName } from "@/design/components/Icon";

/** 하트가 있는 카드의 아이콘(toResultCards) > 서버 분류 */
export function toSavedPlaceCategory(iconName: IconName): SavedPlaceCategory {
  if (iconName === "cutlery") {
    return "RESTAURANT";
  }
  return iconName === "ticket" ? "EVENT" : "ATTRACTION";
}
