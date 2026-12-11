import type { SavedPlaceOrigin } from "@/api/seoulitSavedPlaceApiClient";
import type { SavedPlaceDetail, SavedPlaceDetails } from "./savedPlaceDetails";

// 표시 값 없이 저장한 예전 항목에 채울 기본 값
const EMPTY_DETAIL: SavedPlaceDetail = {
  placeId: null,
  placeName: null,
  category: "ATTRACTION",
  label: null,
  labelLanguage: null,
  imageUrl: null,
  source: null,
  shareId: null,
  placeMentionId: null,
  placeOriginKind: null,
};

// 식별자 키는 주변 장소 (영상 결과와 연결하지 않음)
const isNameKey = (savedKey: string) => !savedKey.startsWith("id:");

/** shareId 가 비어 있는 항목이 있는지 (채우기 조회가 필요한지) */
export function hasSavedPlaceWithoutShareId(savedKeys: string[], details: SavedPlaceDetails): boolean {
  return savedKeys.some((savedKey) => isNameKey(savedKey) && details[savedKey]?.placeOriginKind !== "NEARBY" && !details[savedKey]?.shareId);
}

/**
 * 서버 출처 > 저장 값에 shareId 채우기 (이름이 같고 shareId 가 비어 있는 이름 키 항목만)
 * 바뀐 것이 없으면 null
 */
export function applySavedPlaceOrigins(
  savedKeys: string[],
  details: SavedPlaceDetails,
  origins: SavedPlaceOrigin[],
): SavedPlaceDetails | null {
  const shareIdByName = new Map(origins.map((origin) => [origin.placeName, origin.shareId]));
  let nextDetails = details;
  for (const savedKey of savedKeys) {
    const shareId = shareIdByName.get(savedKey);
    const previous = details[savedKey];
    if (!shareId || !isNameKey(savedKey) || previous?.shareId || previous?.placeOriginKind === "NEARBY") {
      continue;
    }
    nextDetails = {
      ...nextDetails,
      [savedKey]: { ...(previous ?? EMPTY_DETAIL), shareId },
    };
  }
  return nextDetails === details ? null : nextDetails;
}
