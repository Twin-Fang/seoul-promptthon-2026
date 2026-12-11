/**
 * 콘텐츠 분석 장소 묶음 계산: 언어권별 인기 장소, 한 영상에 같이 나온 장소 짝
 * 순수 함수 파일 (서버 응답 > 화면에 그릴 값)
 */
import type { EvidenceVideo, TopPlace, WeeklyReport } from "@/api/seoulitApiTypes";
import { toEvidenceVideoKey } from "../placeNameMerge.ts";

// 언어권 카드: 보여 주는 언어 수, 언어마다 장소 수
export const LANGUAGE_REGION_COUNT = 3;
export const LANGUAGE_REGION_PLACE_COUNT = 5;
// 같이 나온 장소 카드: 보여 주는 짝 수
export const CO_OCCURRING_PAIR_COUNT = 5;
// 언어권 카드에서 빼는 코드: 한국어, 언어를 하나로 정할 수 없는 기타·미상
const EXCLUDED_LANGUAGE_REGION_CODES = ["ko", "other", "unknown"];

export interface LanguageRegionPlace {
  displayName: string;
  // 그 언어 영상 수 (languageShare × 장소 영상 수, 반올림)
  videoCount: number;
}

export interface LanguageRegionRow {
  languageCode: string;
  // 그 주 전체에서 그 언어 영상 수
  videoCount: number;
  places: LanguageRegionPlace[];
}

/**
 * 영상 언어 상위 3개 > 언어마다 많이 나온 장소 상위 5곳
 * languageShare 는 장소별 (그 언어 영상 수 / 장소 영상 수) 라서 영상 수를 곱해 되돌림
 */
export function toLanguageRegionRows(report: Pick<WeeklyReport, "videoCounts" | "topPlaces">): LanguageRegionRow[] {
  return Object.entries(report.videoCounts.byLanguage)
    .filter(([languageCode, videoCount]) => videoCount > 0 && !EXCLUDED_LANGUAGE_REGION_CODES.includes(languageCode.toLowerCase()))
    .sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
    .slice(0, LANGUAGE_REGION_COUNT)
    .map(([languageCode, videoCount]) => ({
      languageCode,
      videoCount,
      places: report.topPlaces
        .map((place) => ({
          displayName: place.displayName,
          videoCount: Math.round((place.languageShare[languageCode] ?? 0) * place.videoCount),
          interestScore: place.interestScore,
        }))
        .filter((place) => place.videoCount > 0)
        .sort((first, second) => second.videoCount - first.videoCount || second.interestScore - first.interestScore)
        .slice(0, LANGUAGE_REGION_PLACE_COUNT)
        .map(({ displayName, videoCount: placeVideoCount }) => ({ displayName, videoCount: placeVideoCount })),
    }))
    .filter((row) => row.places.length > 0);
}

export interface CoOccurringPair {
  pairKey: string;
  firstPlaceName: string;
  secondPlaceName: string;
  videoCount: number;
  // 함께 나온 영상 조회수 합 (모르면 null)
  viewCount: number | null;
}

/**
 * 같은 영상에 함께 나온 장소 짝 > 영상 수 많은 순 (같으면 조회수 큰 순) 상위
 * 오매칭 표시 영상은 빼고, 주소가 없는 영상은 언급 번호가 달라 짝을 만들지 못함
 */
export function toCoOccurringPairs(
  topPlaces: readonly TopPlace[],
  limit: number = CO_OCCURRING_PAIR_COUNT,
): CoOccurringPair[] {
  const placesByVideoKey = new Map<string, { video: EvidenceVideo; placeNames: string[] }>();
  for (const place of topPlaces) {
    for (const evidenceVideo of place.evidenceVideos) {
      if (evidenceVideo.isMarkedMismatch || evidenceVideo.videoUrl === null) continue;
      const videoKey = toEvidenceVideoKey(evidenceVideo);
      const entry = placesByVideoKey.get(videoKey) ?? { video: evidenceVideo, placeNames: [] };
      if (!entry.placeNames.includes(place.displayName)) entry.placeNames.push(place.displayName);
      placesByVideoKey.set(videoKey, entry);
    }
  }
  const pairByKey = new Map<string, CoOccurringPair>();
  for (const { video, placeNames } of placesByVideoKey.values()) {
    const sortedNames = [...placeNames].sort((first, second) => first.localeCompare(second));
    for (let firstIndex = 0; firstIndex < sortedNames.length; firstIndex++) {
      for (let secondIndex = firstIndex + 1; secondIndex < sortedNames.length; secondIndex++) {
        const pairKey = `${sortedNames[firstIndex]}|${sortedNames[secondIndex]}`;
        const pair = pairByKey.get(pairKey) ?? {
          pairKey,
          firstPlaceName: sortedNames[firstIndex],
          secondPlaceName: sortedNames[secondIndex],
          videoCount: 0,
          viewCount: null,
        };
        pair.videoCount += 1;
        if (typeof video.viewCount === "number") pair.viewCount = (pair.viewCount ?? 0) + video.viewCount;
        pairByKey.set(pairKey, pair);
      }
    }
  }
  return [...pairByKey.values()]
    .sort((first, second) => second.videoCount - first.videoCount || (second.viewCount ?? -1) - (first.viewCount ?? -1) || first.pairKey.localeCompare(second.pairKey))
    .slice(0, limit);
}
