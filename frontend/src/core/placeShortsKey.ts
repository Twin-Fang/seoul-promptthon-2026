import type { AnalyzedPlace } from "../api/seoulitApiTypes.ts";

// 서버 PlaceKeyBuilder.normalizeName 과 같은 규칙: 소문자, 글자·숫자만
const toNormalizedName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 이름 > 서버 집계 키 name:{정규화 이름} (글자가 없으면 null) */
export function toPlaceShortsKeyByName(name: string): string | null {
  const normalizedName = toNormalizedName(name);
  return normalizedName ? `name:${normalizedName}` : null;
}

/** 장소 > 서버 집계 키 (대조 성공 official:{baseId}, 아니면 name:{정규화 이름}, 키를 만들 수 없으면 null) */
export function toPlaceShortsKey(place: AnalyzedPlace): string | null {
  if (place.matchStatus === "MATCHED" && place.official?.baseId) {
    return `official:${place.official.baseId}`;
  }
  return toPlaceShortsKeyByName(place.displayName) ?? toPlaceShortsKeyByName(place.nameOriginal);
}
