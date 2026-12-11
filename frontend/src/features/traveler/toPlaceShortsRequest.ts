import type { AnalyzedPlace } from "@/api/seoulitApiTypes";

// 서버 PlaceKeyBuilder.normalizeName 과 같은 규칙: 소문자, 글자·숫자만
const toNormalizedName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 장소 > 서버 집계 키 (대조 성공 official:{baseId}, 아니면 name:{정규화 이름}, 키를 만들 수 없으면 null) */
export function toPlaceShortsKey(place: AnalyzedPlace): string | null {
  if (place.matchStatus === "MATCHED" && place.official?.baseId) {
    return `official:${place.official.baseId}`;
  }
  const normalizedName = toNormalizedName(place.displayName) || toNormalizedName(place.nameOriginal);
  return normalizedName ? `name:${normalizedName}` : null;
}

/** 등장 시점 초 > m:ss */
export function formatAppearanceTime(appearanceSeconds: number): string {
  const minutes = Math.floor(appearanceSeconds / 60);
  const seconds = appearanceSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** 영상 ID > 유튜브 기본 썸네일 */
export const toYouTubeThumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
