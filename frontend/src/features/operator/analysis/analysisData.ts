/**
 * 콘텐츠 분석 계산: 관심 지수 100 환산, 거르기·정렬, 조회수 합, 언어 상위, 언어판 비교, 채널 집계
 * 순수 함수 파일 (서버 응답 > 화면에 그릴 값)
 */
import type { TopPlace, WeeklyReport } from "@/api/seoulitApiTypes";
import { toEvidenceVideoKey } from "../placeNameMerge.ts";

// 표에 보여 주는 장소 수, 상위 언어 칩 수, 반응 좋은 채널 수
export const TOP_PLACE_ROW_COUNT = 12;
export const TOP_LANGUAGE_CHIP_COUNT = 3;
export const TOP_CHANNEL_COUNT = 5;
// 영상 비중이 언어판 비중보다 이 값(%p) 이상 크면 강조
export const LANGUAGE_GAP_HIGHLIGHT_POINTS = 10;
// 조회수를 만 단위로 줄여 보이는 기준
const TEN_THOUSAND = 10000;
const PERCENT_FACTOR = 100;
// 비짓서울 언어판이 있는 언어 (영상 언어 코드 기준, 중국어는 간체·번체를 하나로 봄)
const EDITION_LANGUAGE_CODES = ["en", "ja", "zh", "ru", "es", "fr", "de"];
// 비교에서 빼는 코드: 한국어는 비짓서울 본문 언어(언어판 비중이 아니라 원본), 기타·미상은 언어가 아님
const LANGUAGE_GAP_EXCLUDED_CODES = ["ko", "other", "unknown"];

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

/** 전체 장소 근거 영상 조회수 합 */
export function sumTotalViewCount(topPlaces: readonly TopPlace[]): number {
  return topPlaces.reduce((sum, place) => sum + sumPlaceViewCount(place), 0);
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

export interface LanguageGapRow {
  languageCode: string;
  // 0~1 영상 언어 비중, 비짓서울 언어판 비중
  videoShareRatio: number;
  editionShareRatio: number;
  // 영상 비중 - 언어판 비중 (%p, 반올림)
  gapPoints: number;
  isHighlighted: boolean;
}

/** 언어 코드가 빠진 언어 목록에 들어 있는지 (zh 는 zh-CN·zh-TW 도 같은 언어) */
function isLanguageMissing(languageCode: string, missingLanguages: readonly string[]): boolean {
  return missingLanguages.some(
    (missingCode) => missingCode === languageCode || missingCode.startsWith(`${languageCode}-`),
  );
}

/** 언어 코드 > 비짓서울에 그 언어판이 있는지 (대소문자 무시) */
export function hasLanguageEdition(languageCode: string): boolean {
  return EDITION_LANGUAGE_CODES.includes(languageCode.toLowerCase());
}

/**
 * 영상 언어 비중 vs 비짓서울 언어판 비중 (영상 많은 순, 한국어·기타·미상은 비교하지 않음)
 * 언어판 비중 = 비짓서울에 있는 장소 중 그 언어판을 갖춘 비율 (언어판이 없는 언어는 0)
 */
export function toLanguageGapRows(report: WeeklyReport): LanguageGapRow[] {
  const { total, byLanguage } = report.videoCounts;
  if (total <= 0) {
    return [];
  }
  const registeredPlaces = report.topPlaces.filter((place) => place.isInVisitSeoul);
  return Object.entries(byLanguage)
    .filter(([languageCode, videoCount]) => videoCount > 0 && !LANGUAGE_GAP_EXCLUDED_CODES.includes(languageCode.toLowerCase()))
    .sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
    .map(([languageCode, videoCount]) => {
      const hasEdition = hasLanguageEdition(languageCode);
      const editionShareRatio =
        hasEdition && registeredPlaces.length > 0
          ? registeredPlaces.filter((place) => !isLanguageMissing(languageCode.toLowerCase(), place.missingLanguages)).length /
            registeredPlaces.length
          : 0;
      const videoShareRatio = videoCount / total;
      const gapPoints = Math.round((videoShareRatio - editionShareRatio) * PERCENT_FACTOR);
      return {
        languageCode,
        videoShareRatio,
        editionShareRatio,
        gapPoints,
        isHighlighted: gapPoints >= LANGUAGE_GAP_HIGHLIGHT_POINTS,
      };
    });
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
