/**
 * 좋아요한 장소의 분석 결과 정보: 결과에서 장소 찾기 > 사진 후보·소개·값·나온 장면 뽑기 (순수 함수 파일)
 */
import type { AnalysisResponse, AnalyzedPlace } from "../api/seoulitApiTypes.ts";
import type { SavedPlaceDetail } from "./savedPlaceDetails.ts";
import { toPlaceShortsKey } from "./placeShortsKey.ts";
import { toSecureImageUrl } from "./savedPlaceDetails.ts";
import { toYouTubeThumbnailUrl, toYouTubeWatchUrlAt } from "./youtubeVideoId.ts";

/** 영상에서 나온 장소의 상세에 쓸 값 (없는 값은 null) */
export interface LikedPlaceSource {
  // 결과 안의 장소 번호 (결과 화면 /r/{shareId}?place= 로 이동할 때 사용)
  placeMentionId: number;
  // 쇼츠 수 조회 키 (만들 수 없으면 null)
  placeShortsKey: string | null;
  officialImageUrl: string | null;
  // 그 장소가 나온 첫 장면 캡처
  sceneImageUrl: string | null;
  videoThumbnailUrl: string | null;
  summary: string | null;
  address: string | null;
  subwayInfo: string | null;
  operatingHours: string | null;
  closedDays: string | null;
  priceText: string | null;
  homepage: string | null;
  video: {
    videoId: string;
    title: string | null;
    channelTitle: string | null;
    // 나온 시각(초)부터 재생하는 주소 (시각을 모르면 처음부터)
    watchUrl: string;
    appearanceSeconds: number | null;
  } | null;
}

// 이름 비교: 소문자, 글자·숫자만
const toNormalizedName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// 장면 캡처 주소: 저장소 경로(/api/scene-images/..) 또는 https
const toSceneUrl = (imageUrl: string | null | undefined) => (imageUrl?.startsWith("/") ? imageUrl : toSecureImageUrl(imageUrl));

/** 저장 항목 > 결과 안의 같은 장소 (결과 번호 우선, 없으면 이름) */
export function findAnalyzedPlace(analysis: AnalysisResponse, detail: SavedPlaceDetail | undefined, placeName: string): AnalyzedPlace | null {
  const placeByMentionId = analysis.places.find((place) => place.placeMentionId === detail?.placeMentionId);
  if (placeByMentionId) {
    return placeByMentionId;
  }
  const targetName = toNormalizedName(placeName);
  return (
    analysis.places.find((place) => [place.displayName, place.nameOriginal].some((name) => targetName !== "" && toNormalizedName(name) === targetName)) ?? null
  );
}

/** 분석 결과 + 저장 항목 > 상세 값 (결과에서 장소를 못 찾으면 null) */
export function toLikedPlaceSource(analysis: AnalysisResponse, detail: SavedPlaceDetail | undefined, placeName: string): LikedPlaceSource | null {
  const place = findAnalyzedPlace(analysis, detail, placeName);
  if (place === null) {
    return null;
  }
  const timeline = analysis.timeline;
  // 이 장소가 나온 첫 시각 (시각 순)
  const firstAppearance = timeline?.places
    .find((timelinePlace) => timelinePlace.placeMentionId === place.placeMentionId)
    ?.appearances.slice().sort((first, second) => first.startSeconds - second.startSeconds)[0];
  // 그 장소가 나온 첫 장면 (캡처가 있는 것만)
  const sceneImageUrl =
    timeline?.segments
      .filter((segment) => segment.placeMentionIds.includes(place.placeMentionId))
      .sort((first, second) => first.startSeconds - second.startSeconds)
      .map((segment) => toSceneUrl(segment.imageUrl))
      .find((imageUrl) => imageUrl !== null) ?? null;
  const videoId = analysis.video.platform === "YOUTUBE" ? analysis.video.externalVideoId : null;
  const extras = place.official?.extras;
  return {
    placeMentionId: place.placeMentionId,
    placeShortsKey: toPlaceShortsKey(place),
    officialImageUrl: toSecureImageUrl(extras?.imageUrl),
    sceneImageUrl,
    videoThumbnailUrl: videoId ? toYouTubeThumbnailUrl(videoId) : null,
    summary: place.official?.summary ?? null,
    address: place.official?.address ?? null,
    subwayInfo: place.official?.subwayInfo ?? null,
    operatingHours: place.official?.operatingHours ?? null,
    closedDays: extras?.closedDays ?? null,
    priceText: extras?.priceText ?? null,
    homepage: extras?.homepage ?? null,
    video: videoId
      ? {
          videoId,
          title: analysis.video.title,
          channelTitle: analysis.video.channelTitle,
          watchUrl: toYouTubeWatchUrlAt(videoId, firstAppearance?.startSeconds ?? 0),
          appearanceSeconds: firstAppearance?.startSeconds ?? null,
        }
      : null,
  };
}

/**
 * 카드 사진 후보 순서: 공식 사진 > 첫 장면 캡처 > 영상 썸네일 (앞 사진이 안 열리면 다음)
 * 주변 장소는 영상과 무관하므로 저장된 사진·상세 조회 사진만
 */
export function toLikedPlacePhotoUrls(
  detail: SavedPlaceDetail | undefined,
  source: LikedPlaceSource | null,
  nearbyImageUrl: string | null,
): string[] {
  const candidates =
    detail?.placeOriginKind === "NEARBY"
      ? [detail.imageUrl, nearbyImageUrl]
      : [detail?.imageUrl, source?.officialImageUrl, source?.sceneImageUrl, source?.videoThumbnailUrl];
  return candidates.filter((imageUrl, index): imageUrl is string => Boolean(imageUrl) && candidates.indexOf(imageUrl) === index);
}
