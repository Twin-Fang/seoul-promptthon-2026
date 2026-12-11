/**
 * 같은 이름 장소 합치기: 이름 정규화(공백·기호·대소문자 무시) 후 같은 이름은 한 줄로, 영상 수는 합산
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type { TopPlace } from "@/api/seoulitApiTypes";
import type { AreaPlace } from "@/api/seoulitOperatorApiTypes";

/** 지역 대표 장소 한 줄: 합친 장소들의 키를 모두 가짐 (상태 칩을 찾을 때 씀) */
export interface MergedAreaPlace extends AreaPlace {
  placeKeys: string[];
}

/** 장소 이름 > 비교용 이름 ("별마당 도서관" = "별마당도서관", 대소문자·기호 무시) */
export function normalizePlaceName(displayName: string): string {
  const normalizedName = displayName.normalize("NFC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
  return normalizedName === "" ? displayName.trim() : normalizedName;
}

// 이름이 같은 장소끼리 묶음 (묶음 순서 = 처음 나온 순서)
function groupByNormalizedName<Place extends { displayName: string }>(places: readonly Place[]): Place[][] {
  const placesByName = new Map<string, Place[]>();
  for (const place of places) {
    const normalizedName = normalizePlaceName(place.displayName);
    placesByName.set(normalizedName, [...(placesByName.get(normalizedName) ?? []), place]);
  }
  return [...placesByName.values()];
}

/** 지역 대표 장소: 같은 이름은 영상 수·조회수 합산, 영상 많은 순(같으면 조회수 큰 순) */
export function mergeAreaPlacesByName(places: readonly AreaPlace[]): MergedAreaPlace[] {
  return groupByNormalizedName(places)
    .map((group) => {
      // 영상이 가장 많은 장소의 이름·분류를 대표로
      const [leadPlace] = [...group].sort((first, second) => second.videoCount - first.videoCount);
      return {
        ...leadPlace,
        videoCount: group.reduce((total, place) => total + place.videoCount, 0),
        viewCount: group.reduce((total, place) => total + place.viewCount, 0),
        placeKeys: group.map((place) => place.placeKey),
      };
    })
    .sort((first, second) => second.videoCount - first.videoCount || second.viewCount - first.viewCount);
}

// 언어 비중: 영상 수로 가중 평균
function mergeLanguageShare(group: readonly TopPlace[]): Record<string, number> {
  const totalVideoCount = group.reduce((total, place) => total + place.videoCount, 0);
  if (totalVideoCount === 0) return group[0].languageShare;
  const weightedShare: Record<string, number> = {};
  for (const place of group) {
    for (const [languageCode, share] of Object.entries(place.languageShare)) {
      weightedShare[languageCode] = (weightedShare[languageCode] ?? 0) + (share * place.videoCount) / totalVideoCount;
    }
  }
  return weightedShare;
}

/** 콘텐츠 분석 TOP 장소: 같은 이름은 관심 점수·영상·제출 합산, 근거 영상은 중복 없이 이어 붙임 (관심 점수 높은 장소가 대표) */
export function mergeTopPlacesByName(places: readonly TopPlace[]): TopPlace[] {
  return groupByNormalizedName(places).map((group) => {
    if (group.length === 1) return group[0];
    const [leadPlace] = [...group].sort((first, second) => second.interestScore - first.interestScore);
    const evidenceVideoById = new Map(
      group.flatMap((place) => place.evidenceVideos).map((evidenceVideo) => [evidenceVideo.placeMentionId, evidenceVideo]),
    );
    return {
      ...leadPlace,
      interestScore: group.reduce((total, place) => total + place.interestScore, 0),
      videoCount: group.reduce((total, place) => total + place.videoCount, 0),
      submittedCount: group.reduce((total, place) => total + place.submittedCount, 0),
      languageShare: mergeLanguageShare(group),
      missingLanguages: [...new Set(group.flatMap((place) => place.missingLanguages))],
      evidenceVideos: [...evidenceVideoById.values()],
    };
  });
}
