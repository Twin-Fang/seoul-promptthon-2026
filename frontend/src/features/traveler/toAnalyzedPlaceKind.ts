import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { toPlaceKind, type PlaceKind } from "@/core/placeKind";

/** 분석 장소 > 세분류 (지도 업종, 원문·표시 이름, 데이터 분류) */
export function toAnalyzedPlaceKind(place: AnalyzedPlace): PlaceKind {
  return toPlaceKind({
    category: place.category,
    businessType: place.locatedPlace?.businessType,
    name: place.official?.title ?? place.nameOriginal,
  });
}
