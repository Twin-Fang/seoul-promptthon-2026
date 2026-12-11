import type { AnalysisResponse, AnalyzedPlace } from "@/api/seoulitApiTypes";

/** 장소 줄 순서: 영상 첫 등장 시각 순, 시각을 모르는 장소는 원래 순서로 뒤에 */
export function orderPlacesByAppearance(analysis: AnalysisResponse): AnalyzedPlace[] {
  const firstSecondsById = new Map(
    analysis.timeline?.places.map((place) => [
      place.placeMentionId,
      Math.min(...place.appearances.map((range) => range.startSeconds)),
    ]),
  );
  const toSortKey = (place: AnalyzedPlace) =>
    firstSecondsById.get(place.placeMentionId) ?? Number.MAX_SAFE_INTEGER;
  return [...analysis.places].sort((first, second) => toSortKey(first) - toSortKey(second));
}
