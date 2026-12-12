/**
 * 대시보드 그래프용 값 변환: 서버 응답 > 그래프에 그릴 배열 (순수 함수, 응답에 있는 필드만 씀)
 */
import type {
  AccuracyMetrics,
  CallsByTarget,
  FoodCount,
  ProcessingSummary,
  RecentCall,
  RetrievalStatistics,
  ThemeCount,
  TopPlace,
  WeeklyReport,
} from "@/api/seoulitApiTypes";

// 그래프에 그리는 상위 항목 수 (장소·주제·음식)
export const TOP_PLACE_CHART_COUNT = 10;
export const TOP_KEYWORD_CHART_COUNT = 8;
// 날짜별 그래프에 그리는 최근 일수 (하트)
export const DAILY_CHART_DAY_COUNT = 14;
const PERCENT_FACTOR = 100;
const MILLISECONDS_PER_SECOND = 1000;

export interface LabelledCount {
  label: string;
  count: number;
}

export interface TopPlaceBar {
  displayName: string;
  interestScore: number;
  // 비짓서울(공식 데이터)에 일치하는 곳 (그래프에서 색을 달리함)
  isInVisitSeoul: boolean;
}

/** 관심 장소 > 관심점수 막대 (서버가 정한 순위 그대로 위에서 limit 개) */
export function toTopPlaceBars(
  topPlaces: readonly TopPlace[],
  limit: number = TOP_PLACE_CHART_COUNT,
): TopPlaceBar[] {
  return topPlaces.slice(0, limit).map((place) => ({
    displayName: place.displayName,
    interestScore: place.interestScore,
    isInVisitSeoul: place.isInVisitSeoul,
  }));
}

/** 주제·음식 > 영상 수 많은 순 막대 (0건 제외, 같으면 서버 순서 유지) */
export function toKeywordBars(
  keywordCounts: ReadonlyArray<ThemeCount | FoodCount> | undefined,
  limit: number = TOP_KEYWORD_CHART_COUNT,
): LabelledCount[] {
  if (keywordCounts === undefined) {
    return [];
  }
  return keywordCounts
    .map((keywordCount) => ({
      label: "theme" in keywordCount ? keywordCount.theme : keywordCount.name,
      count: keywordCount.videoCount,
    }))
    .filter((bar) => bar.count > 0)
    .sort((first, second) => second.count - first.count)
    .slice(0, limit);
}

/** 날짜별 건수 > 최근 N일 (날짜 오래된 순) */
export function toRecentDailySeries(
  dailyCounts: ReadonlyArray<{ date: string; count: number }>,
  dayCount: number = DAILY_CHART_DAY_COUNT,
): { dates: string[]; counts: number[] } {
  const recentCounts = [...dailyCounts]
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-dayCount);
  return {
    dates: recentCounts.map((dailyCount) => dailyCount.date),
    counts: recentCounts.map((dailyCount) => dailyCount.count),
  };
}

/** 처리 비용 > 토큰 입력·출력 (둘 다 0이면 빈 배열) */
export function toTokenSplit(summary: ProcessingSummary): LabelledCount[] {
  if (summary.inputTokens + summary.outputTokens === 0) {
    return [];
  }
  return [
    { label: "입력 토큰", count: summary.inputTokens },
    { label: "출력 토큰", count: summary.outputTokens },
  ];
}

export interface CallTargetStat {
  target: string;
  callCount: number;
  successCount: number;
  failureCount: number;
  averageSeconds: number;
  // 토큰 기록이 없는 대상은 null
  totalTokens: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
}

/** 대상별 호출 > 그래프용 통계 (호출 수 많은 순) */
export function toCallTargetStats(
  callsByTarget: readonly CallsByTarget[],
): CallTargetStat[] {
  return callsByTarget
    .map((targetCalls) => {
      const hasTokens =
        targetCalls.inputTokens !== null || targetCalls.outputTokens !== null;
      return {
        target: targetCalls.target,
        callCount: targetCalls.callCount,
        successCount: Math.max(targetCalls.callCount - targetCalls.failureCount, 0),
        failureCount: targetCalls.failureCount,
        averageSeconds: targetCalls.averageDurationMilliseconds / MILLISECONDS_PER_SECOND,
        totalTokens: hasTokens
          ? (targetCalls.inputTokens ?? 0) + (targetCalls.outputTokens ?? 0)
          : null,
        inputTokens: targetCalls.inputTokens,
        outputTokens: targetCalls.outputTokens,
      };
    })
    .sort((first, second) => second.callCount - first.callCount);
}

/** 전체 호출 성공률 (0~1, 호출이 없으면 null) */
export function toOverallSuccessRate(
  callsByTarget: readonly CallsByTarget[],
): number | null {
  const totalCallCount = callsByTarget.reduce((sum, calls) => sum + calls.callCount, 0);
  if (totalCallCount === 0) {
    return null;
  }
  const totalFailureCount = callsByTarget.reduce((sum, calls) => sum + calls.failureCount, 0);
  return Math.max(totalCallCount - totalFailureCount, 0) / totalCallCount;
}

export interface RecentCallPoint {
  createdAt: string;
  target: string;
  durationSeconds: number;
  isSuccess: boolean;
}

/** 최근 호출 > 시간 흐름(오래된 순) 응답 시간 점 */
export function toRecentCallPoints(
  recentCalls: readonly RecentCall[],
): RecentCallPoint[] {
  return [...recentCalls]
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
    .map((recentCall) => ({
      createdAt: recentCall.createdAt,
      target: recentCall.target,
      durationSeconds: recentCall.durationMilliseconds / MILLISECONDS_PER_SECOND,
      isSuccess: recentCall.isSuccess,
    }));
}

export interface PercentBar {
  label: string;
  percent: number;
}

/** 정확도 평가 지표 > 퍼센트 막대 (분모 0이라 null 인 지표는 뺌) */
export function toAccuracyBars(metrics: AccuracyMetrics): PercentBar[] {
  const candidates: Array<[string, number | null]> = [
    ["추출 정밀도", metrics.extractionPrecision],
    ["추출 재현율", metrics.extractionRecall],
    ["공식 정보 대조 정확도", metrics.matchingPrecision],
    ["공식 정보 대조 재현율", metrics.matchingRecall],
    ["공식 정보 대조 판정 정확도", metrics.matchDecisionAccuracy],
  ];
  return candidates.flatMap(([label, rate]) =>
    rate === null ? [] : [{ label, percent: rate * PERCENT_FACTOR }],
  );
}

/** 검색 방식별 매칭률 > 퍼센트 막대 (값 없는 방식은 뺌) */
export function toRetrievalBars(retrieval: RetrievalStatistics): PercentBar[] {
  const candidates: Array<[string, number | null]> = [
    ["의미 + 키워드 검색", retrieval.hybridMatchRate],
    ["키워드 검색만", retrieval.keywordOnlyMatchRate],
  ];
  return candidates.flatMap(([label, rate]) =>
    rate === null ? [] : [{ label, percent: rate * PERCENT_FACTOR }],
  );
}

/** 주간 리포트가 비었는지: 분석한 영상도, 순위도, 오매칭 표시 장소도 없음 */
export function isWeeklyReportEmpty(report: WeeklyReport): boolean {
  return (
    report.videoCounts.total === 0 &&
    report.topPlaces.length === 0 &&
    report.mismatchMarkedPlaces.length === 0
  );
}
