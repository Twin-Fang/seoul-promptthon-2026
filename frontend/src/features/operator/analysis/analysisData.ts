/**
 * 콘텐츠 분석 계산: 관심 지수 100 환산, 거르기·정렬, 조회수 합, 외국어 영상 수, 좋아요 비율, 언어 상위, 채널 집계
 * 순수 함수 파일 (서버 응답 > 화면에 그릴 값)
 */
import type { EvidenceVideo, TopPlace } from "@/api/seoulitApiTypes";
import { toEvidenceVideoKey } from "../placeNameMerge.ts";

// 표에 보여 주는 장소 수, 상위 언어 칩 수, 반응 좋은 채널 수
export const TOP_PLACE_ROW_COUNT = 12;
export const TOP_LANGUAGE_CHIP_COUNT = 3;
export const TOP_CHANNEL_COUNT = 5;
// 조회수를 만 단위로 줄여 보이는 기준
const TEN_THOUSAND = 10000;
const PERCENT_FACTOR = 100;
// 선택한 주 하나만 집계하는 카드의 기간 표시 (3개월 그래프·전체 기간 카드와 구분)
export const WEEK_PERIOD_LABEL = "선택한 주";
// 외국어 영상 수에서 빼는 코드: 한국어, 언어를 알 수 없는 영상 (기타 other 는 외국어로 셈)
const NON_FOREIGN_LANGUAGE_CODES = ["ko", "unknown"];
// 좋아요 비율을 믿을 수 있는 최소 조회수 합 (이보다 적으면 비율을 내지 않음)
const MINIMUM_VIEW_COUNT_FOR_LIKE_RATIO = 1000;
const LIKE_RATIO_FRACTION_DIGITS = 1;

export type VisitSeoulFilter = "all" | "missingOnly";
export const ALL_FILTER_VALUE = "all";

export interface AnalysisFilter {
  // 분류 코드, 전체면 ALL_FILTER_VALUE
  category: string;
  // 영상 언어 코드, 전체면 ALL_FILTER_VALUE
  language: string;
  visitSeoul: VisitSeoulFilter;
}

export type VisitSeoulStatus = "registered" | "needsTranslation" | "missing";

/** 최고 점수 = 100 으로 환산 (최고가 0 이하면 0) */
export function toInterestIndex(interestScore: number, highestInterestScore: number): number {
  if (highestInterestScore <= 0) {
    return 0;
  }
  return Math.round((interestScore / highestInterestScore) * PERCENT_FACTOR);
}

/** 장소 목록 > 가장 높은 관심 점수 (없으면 0) */
export function findHighestInterestScore(topPlaces: readonly TopPlace[]): number {
  return topPlaces.reduce((highest, place) => Math.max(highest, place.interestScore), 0);
}

/** 오매칭 표시된 영상을 뺀 근거 영상 조회수 합 */
export function sumPlaceViewCount(place: TopPlace): number {
  return sumPlaceEngagement(place, "viewCount") ?? 0;
}

/** 확인된 영상 반응만 합산하고 값이 전혀 없으면 0과 구분한다. */
export function sumPlaceEngagement(
  place: TopPlace,
  metric: "viewCount" | "likeCount" | "commentCount",
): number | null {
  const reportedValues = place.evidenceVideos
    .filter((video) => !video.isMarkedMismatch)
    .map((video) => video[metric])
    .filter((value): value is number => value != null);
  return reportedValues.length === 0 ? null : reportedValues.reduce((sum, value) => sum + value, 0);
}

/** 오매칭이 아닌 근거 영상 (같은 영상은 한 번만, 여러 장소에 나와도 하나로) */
export function listDistinctEvidenceVideos(topPlaces: readonly TopPlace[]): EvidenceVideo[] {
  const videoByKey = new Map<string, EvidenceVideo>();
  for (const place of topPlaces) {
    for (const evidenceVideo of place.evidenceVideos) {
      const videoKey = toEvidenceVideoKey(evidenceVideo);
      if (!evidenceVideo.isMarkedMismatch && !videoByKey.has(videoKey)) {
        videoByKey.set(videoKey, evidenceVideo);
      }
    }
  }
  return [...videoByKey.values()];
}

/** 전체 근거 영상 조회수 합 (한 영상에 장소가 여럿이어도 한 번만) */
export function sumTotalViewCount(topPlaces: readonly TopPlace[]): number {
  return listDistinctEvidenceVideos(topPlaces).reduce((sum, video) => sum + (video.viewCount ?? 0), 0);
}

/** 언어별 영상 수 > 외국어 영상 수 (한국어·미상 제외, 기타는 포함, 대소문자 무시) */
export function countForeignLanguageVideos(byLanguage: Readonly<Record<string, number>>): number {
  return Object.entries(byLanguage)
    .filter(([languageCode]) => !NON_FOREIGN_LANGUAGE_CODES.includes(languageCode.toLowerCase()))
    .reduce((sum, [, videoCount]) => sum + videoCount, 0);
}

/**
 * 장소의 좋아요 비율 글자 ("3.4%"): 좋아요 합 / 조회수 합, 조회수를 아는 영상만 계산
 * 조회수 합이 1,000 미만이거나 좋아요 수를 받은 영상이 없으면 "-"
 */
export function formatLikeRatio(place: TopPlace): string {
  const viewedVideos = place.evidenceVideos.filter(
    (video) => !video.isMarkedMismatch && typeof video.viewCount === "number",
  );
  const viewCountSum = viewedVideos.reduce((sum, video) => sum + (video.viewCount ?? 0), 0);
  const hasLikeCountData = viewedVideos.some((video) => typeof video.likeCount === "number");
  if (viewCountSum < MINIMUM_VIEW_COUNT_FOR_LIKE_RATIO || !hasLikeCountData) {
    return "-";
  }
  const likeCountSum = viewedVideos.reduce((sum, video) => sum + (video.likeCount ?? 0), 0);
  return `${((likeCountSum / viewCountSum) * PERCENT_FACTOR).toFixed(LIKE_RATIO_FRACTION_DIGITS)}%`;
}

/** 조회수 > 만 단위 글자 (1만 미만은 그대로, 1만 이상은 반올림한 만) */
export function formatViewCount(viewCount: number): string {
  if (viewCount < TEN_THOUSAND) {
    return viewCount.toLocaleString("en-US");
  }
  return `${Math.round(viewCount / TEN_THOUSAND).toLocaleString("en-US")}만`;
}

/** 비짓서울 상태: 없음 > 번역 필요(빠진 언어 있음) > 등록됨 */
export function toVisitSeoulStatus(place: TopPlace): VisitSeoulStatus {
  if (!place.isInVisitSeoul) {
    return "missing";
  }
  return place.missingLanguages.length > 0 ? "needsTranslation" : "registered";
}

/** 언어 비중 > 비중 큰 순 상위 언어 코드 */
export function toTopLanguageCodes(
  languageShare: Record<string, number>,
  limit: number = TOP_LANGUAGE_CHIP_COUNT,
): string[] {
  return Object.entries(languageShare)
    .filter(([, shareRatio]) => shareRatio > 0)
    .sort(([, firstShare], [, secondShare]) => secondShare - firstShare)
    .slice(0, limit)
    .map(([languageCode]) => languageCode);
}

/** 분류·언어·비짓서울 거르기 > 관심 지수 높은 순 위에서 limit 개 */
export function selectTopPlaceRows(
  topPlaces: readonly TopPlace[],
  filter: AnalysisFilter,
  limit: number = TOP_PLACE_ROW_COUNT,
): TopPlace[] {
  return topPlaces
    .filter((place) => filter.category === ALL_FILTER_VALUE || place.category === filter.category)
    .filter((place) => filter.language === ALL_FILTER_VALUE || (place.languageShare[filter.language] ?? 0) > 0)
    .filter((place) => filter.visitSeoul === "all" || toVisitSeoulStatus(place) === "missing")
    .sort((first, second) => second.interestScore - first.interestScore || first.rank - second.rank || first.placeKey.localeCompare(second.placeKey))
    .slice(0, limit);
}

/** 장소들에 나온 분류 코드 (가나다 아닌 처음 나온 순, 중복 제외) */
export function listCategoryCodes(topPlaces: readonly TopPlace[]): string[] {
  const categoryCodes: string[] = [];
  for (const place of topPlaces) {
    if (place.category !== null && !categoryCodes.includes(place.category)) {
      categoryCodes.push(place.category);
    }
  }
  return categoryCodes;
}

export interface ChannelRow {
  channelTitle: string;
  videoCount: number;
  // 조회수를 아는 영상이 하나도 없으면 null (0 과 구분)
  viewCount: number | null;
}

/** 근거 영상 > 채널별 영상 수·조회수 합, 조회수 큰 순 상위 (같은 영상이 여러 장소에 있어도 한 번만) */
export function toTopChannels(
  topPlaces: readonly TopPlace[],
  limit: number = TOP_CHANNEL_COUNT,
): ChannelRow[] {
  const seenVideoKeys = new Set<string>();
  const rowByChannel = new Map<string, ChannelRow>();
  for (const place of topPlaces) {
    for (const evidenceVideo of place.evidenceVideos) {
      const videoKey = toEvidenceVideoKey(evidenceVideo);
      if (
        evidenceVideo.isMarkedMismatch ||
        evidenceVideo.channelTitle === null ||
        seenVideoKeys.has(videoKey)
      ) {
        continue;
      }
      seenVideoKeys.add(videoKey);
      const row = rowByChannel.get(evidenceVideo.channelTitle) ?? {
        channelTitle: evidenceVideo.channelTitle,
        videoCount: 0,
        viewCount: null,
      };
      row.videoCount += 1;
      if (typeof evidenceVideo.viewCount === "number") {
        row.viewCount = (row.viewCount ?? 0) + evidenceVideo.viewCount;
      }
      rowByChannel.set(evidenceVideo.channelTitle, row);
    }
  }
  return [...rowByChannel.values()]
    .sort((first, second) => (second.viewCount ?? -1) - (first.viewCount ?? -1))
    .slice(0, limit);
}
