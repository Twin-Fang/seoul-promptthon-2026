import type { AnalysisResponse } from "@/api/seoulitApiTypes";

/** 다시 읽은 결과 > 지금 결과에 번역된 장소 글만 합침: 같은 장소 번호의 공식 정보·이름만 바꾸고 나머지(타임라인, 장소 순서·번호)는 그대로, 바뀐 것이 없으면 지금 결과를 그대로 돌려줌 */
export function mergeTranslatedPlaces(current: AnalysisResponse, refreshed: AnalysisResponse): AnalysisResponse {
  const refreshedPlaceById = new Map(refreshed.places.map((place) => [place.placeMentionId, place]));
  let hasChange = false;
  const places = current.places.map((place) => {
    const refreshedPlace = refreshedPlaceById.get(place.placeMentionId);
    if (!refreshedPlace) {
      return place;
    }
    const isSame =
      refreshedPlace.displayName === place.displayName &&
      JSON.stringify(refreshedPlace.official) === JSON.stringify(place.official);
    if (isSame) {
      return place;
    }
    hasChange = true;
    return { ...place, displayName: refreshedPlace.displayName, official: refreshedPlace.official };
  });
  return hasChange ? { ...current, places } : current;
}
