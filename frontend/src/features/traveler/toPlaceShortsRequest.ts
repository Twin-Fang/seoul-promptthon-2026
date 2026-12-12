/** 등장 시점 초 > m:ss */
export function formatAppearanceTime(appearanceSeconds: number): string {
  const minutes = Math.floor(appearanceSeconds / 60);
  const seconds = appearanceSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// 원본은 core (좋아요 화면과 공용), 기존 불러오는 곳 유지용
export { toPlaceShortsKey } from "../../core/placeShortsKey.ts";
export { toYouTubeThumbnailUrl } from "../../core/youtubeVideoId.ts";
