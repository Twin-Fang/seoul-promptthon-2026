import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { IconName } from "@/design/components/Icon";
import { toPlaceKind, type PlaceKind } from "@/core/placeKind";

// 세분류 > 아이콘
export const ICON_NAME_BY_PLACE_KIND: Record<PlaceKind, IconName> = {
  attraction: "camera",
  restaurant: "cutlery",
  cafe: "cup",
  bar: "glass",
  market: "basket",
  shopping: "store",
  heritage: "landmark",
  culture: "frame",
  nature: "tree",
  view: "moon",
  street: "signpost",
  accommodation: "bed",
  festival: "sparkles",
  activity: "ticket",
  place: "mapPin",
};

/** 분석 장소 > 세분류 (지도 업종, 원문·표시 이름, 데이터 분류) */
export function toAnalyzedPlaceKind(place: AnalyzedPlace): PlaceKind {
  return toPlaceKind({
    category: place.category,
    businessType: place.locatedPlace?.businessType,
    name: place.official?.title ?? place.nameOriginal,
  });
}
