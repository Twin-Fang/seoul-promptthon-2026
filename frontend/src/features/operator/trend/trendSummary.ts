/**
 * 동향 화면 계산: 핵심 숫자, 급상승 지역 순위, 영상 언어 대 번역 필요 비교
 * 순수 함수 파일 (타입 외에 trendData 만 불러옴)
 */
import type {
  OperatorAreas,
  OperatorTodos,
  TrendArea,
} from "@/api/seoulitOperatorApiTypes";
import { toLanguageShare } from "./trendData.ts";

// 급상승 순위에 보이는 지역 수
export const RISING_RANKING_LIMIT = 5;
// 언어 비교에 보이는 언어 수
export const LANGUAGE_COMPARISON_LIMIT = 5;

export interface TrendKeyNumbers {
  videoCount: number;
  todoCount: number;
  // 뜨는 지역을 아직 못 불러왔거나 쓸 수 없으면 null
  risingAreaCount: number | null;
  // 영상에 나왔지만 비짓서울에 없는 곳
  missingFromVisitSeoulCount: number;
}

/** 할 일·뜨는 지역 > 핵심 숫자 4개 (할 일 = 새로 만들기·확인·번역·갱신 4목록 합) */
export function toTrendKeyNumbers(
  todos: OperatorTodos,
  areas: OperatorAreas | null,
): TrendKeyNumbers {
  return {
    videoCount: todos.totalVideoCount,
    todoCount:
      todos.newContent.length +
      todos.verify.length +
      todos.translate.length +
      todos.outdated.length,
    risingAreaCount:
      areas !== null && areas.isAvailable
        ? areas.areas.filter((area) => area.isRising).length
        : null,
    missingFromVisitSeoulCount: todos.newContent.length,
  };
}

/** 급상승 지역만 배수 큰 순으로 최대 limit 곳 */
export function toRisingAreaRanking(
  areas: OperatorAreas | null,
  limit: number = RISING_RANKING_LIMIT,
): TrendArea[] {
  if (areas === null || !areas.isAvailable) return [];
  return areas.areas
    .filter((area) => area.isRising)
    .sort((first, second) => second.multiple - first.multiple)
    .slice(0, limit);
}

export interface LanguageComparisonEntry {
  language: string;
  videoCount: number;
  // 전체 영상 중 비중 (0~1)
  videoRatio: number;
  // 그 언어 안내가 없어 번역이 필요한 장소 수
  translateNeededPlaceCount: number;
}

/** 영상 많은 언어 순 > 영상 비중과 번역 필요 장소 수 (translate 목록의 missingLanguages 기준) */
export function toLanguageComparison(
  todos: OperatorTodos,
  limit: number = LANGUAGE_COMPARISON_LIMIT,
): LanguageComparisonEntry[] {
  const share = toLanguageShare(todos);
  const totalVideoCount = share.reduce((sum, entry) => sum + entry.videoCount, 0);
  const translateCountByLanguage = new Map<string, number>();
  for (const item of todos.translate) {
    for (const language of new Set(item.missingLanguages)) {
      translateCountByLanguage.set(language, (translateCountByLanguage.get(language) ?? 0) + 1);
    }
  }
  return share.slice(0, limit).map((entry) => ({
    language: entry.language,
    videoCount: entry.videoCount,
    videoRatio: totalVideoCount === 0 ? 0 : entry.videoCount / totalVideoCount,
    translateNeededPlaceCount: translateCountByLanguage.get(entry.language) ?? 0,
  }));
}
