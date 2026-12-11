import { toCategoryName, toKoreanCategoryCode } from "@/core/categoryLabels";
import type { PlaceKind } from "@/core/placeKind";
import { Icon } from "@/design/components/Icon";
import { ICON_NAME_BY_PLACE_KIND } from "@/design/placeKindIcons";

/** 관리 화면의 분류는 응답 형식과 관계없이 같은 이름과 아이콘을 사용 */
export function OperatorCategoryLabel({ category }: { category: string }) {
  const categoryCode = toKoreanCategoryCode(category);
  const iconName = Object.hasOwn(ICON_NAME_BY_PLACE_KIND, categoryCode)
    ? ICON_NAME_BY_PLACE_KIND[categoryCode as PlaceKind]
    : "mapPin";
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon name={iconName} className="size-4 shrink-0 text-accent-text" />
      <span>{toCategoryName(categoryCode, "ko")}</span>
    </span>
  );
}
