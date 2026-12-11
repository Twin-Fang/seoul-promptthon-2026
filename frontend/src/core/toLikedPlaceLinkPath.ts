import { toPlacePagePath, toSharedResultPlacePath } from "./routes.ts";
import type { SavedPlaceDetail } from "./savedPlaceDetails.ts";

/**
 * 좋아요 카드 > 눌렀을 때 열 주소 (알맞은 곳이 없으면 null: 링크가 아님)
 * 주변 장소 > /place/{id}, 영상 장소 > /r/{shareId}?place={번호} (번호는 저장값, 없으면 결과에서 찾은 번호)
 */
export function toLikedPlaceLinkPath(detail: SavedPlaceDetail | undefined, foundPlaceMentionId: number | null): string | null {
  if (detail === undefined) {
    return null;
  }
  if (detail.placeOriginKind === "NEARBY") {
    return detail.placeId === null ? null : toPlacePagePath(detail.placeId);
  }
  const placeMentionId = detail.placeMentionId ?? foundPlaceMentionId;
  return detail.shareId === null || placeMentionId === null ? null : toSharedResultPlacePath(detail.shareId, placeMentionId);
}
