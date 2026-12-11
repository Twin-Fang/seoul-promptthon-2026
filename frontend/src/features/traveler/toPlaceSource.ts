import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { ResultMessages } from "@/i18n/ResultMessages";

/** 장소 카드의 확인 출처 라벨과 색: 공식 > 인허가 데이터 > 지도 검색 > 없음 */
export function toPlaceSource(place: AnalyzedPlace, messages: ResultMessages) {
  if (place.matchStatus === "MATCHED" && place.official !== null) {
    return { text: messages.officialSourceText, textClassName: "text-tag-teal" };
  }
  if (place.locatedPlace?.source === "publicData") {
    return { text: messages.publicDataSourceText, textClassName: "text-tag-purple" };
  }
  if (place.locatedPlace) {
    return { text: messages.mapDataSourceText, textClassName: "text-tag-purple" };
  }
  return { text: messages.missingSourceText, textClassName: "text-text-muted" };
}

// 타임라인 점·지도 점이 함께 쓰는 색 (순서대로 돌려 씀)
const DOT_CLASS_NAMES = ["bg-tag-pink", "bg-tag-teal", "bg-tag-orange", "bg-tag-purple"];

export const toPlaceDotClassName = (placeIndex: number) =>
  DOT_CLASS_NAMES[placeIndex % DOT_CLASS_NAMES.length];
