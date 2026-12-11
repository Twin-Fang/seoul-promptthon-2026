import type { SavedPlaceDetails } from "./savedPlaceDetails";

// 식별자 키 접두사 (예전 이름 키와 구분)
const PLACE_ID_KEY_PREFIX = "id:";

/** 저장 키: 식별자가 있으면 "id:식별자", 없으면 장소 이름 (예전 저장 형식과 같음) */
export function toSavedPlaceKey(placeId: string | null | undefined, placeName: string): string {
  return placeId ? `${PLACE_ID_KEY_PREFIX}${placeId}` : placeName;
}

interface SavedPlaceStoreState {
  savedKeys: string[];
  details: SavedPlaceDetails;
}

/**
 * 예전 이름 키 > 식별자 키 옮기기: 목록 교체 + 표시 값 이동 (옮길 것이 없으면 null)
 * 같은 이름의 서로 다른 장소는 구분 불가 > 먼저 보인 카드가 차지
 */
export function migrateLegacySavedPlace(
  { savedKeys, details }: SavedPlaceStoreState,
  legacyName: string,
  savedKey: string,
): SavedPlaceStoreState | null {
  if (legacyName === savedKey || !savedKeys.includes(legacyName)) {
    return null;
  }
  const keptKeys = savedKeys.filter((key) => key !== legacyName);
  const nextKeys = keptKeys.includes(savedKey) ? keptKeys : savedKeys.map((key) => (key === legacyName ? savedKey : key));
  const { [legacyName]: legacyDetail, ...otherDetails } = details;
  return {
    savedKeys: nextKeys,
    details: legacyDetail && !otherDetails[savedKey] ? { ...otherDetails, [savedKey]: legacyDetail } : otherDetails,
  };
}
