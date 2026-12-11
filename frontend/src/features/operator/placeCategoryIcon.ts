/**
 * 장소 분류 > 아이콘 (분류 코드와 한국어 이름 둘 다 받음, 분류 > 아이콘 표는 여행자 화면과 같은 것을 씀)
 */
import { toCategoryName } from "@/core/categoryLabels";
import { toPlaceKind, type PlaceKind } from "@/core/placeKind";
import type { IconName } from "@/design/components/Icon";
import { ICON_NAME_BY_PLACE_KIND } from "@/features/traveler/toAnalyzedPlaceKind";

// 여행자 화면 표에 아이콘이 따로 없는 분류(한국어 이름·코드) > 아이콘
const iconNameByExtraCategory: Record<string, IconName> = {
  "길거리 음식": "basket",
  상점: "store",
  공원: "tree",
  "공원·자연": "tree",
  nature: "tree",
  숙박: "bed",
};

const placeKinds = Object.keys(ICON_NAME_BY_PLACE_KIND) as PlaceKind[];

/** 분류(코드 또는 한국어 이름) > 아이콘, 없거나 모르면 장소 핀 */
export function toPlaceCategoryIconName(category: string | null): IconName {
  if (category === null) {
    return ICON_NAME_BY_PLACE_KIND.place;
  }
  const iconNameFromAlias = iconNameByExtraCategory[category];
  if (iconNameFromAlias !== undefined) {
    return iconNameFromAlias;
  }
  // 한국어 이름(카페, 음식점, 명소 ...)은 코드로 되돌려서 찾음
  const kindFromKoreanName = placeKinds.find(
    (placeKind) => toCategoryName(placeKind, "ko") === category,
  );
  return ICON_NAME_BY_PLACE_KIND[kindFromKoreanName ?? toPlaceKind({ category })];
}
