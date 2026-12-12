/**
 * 할 일 항목 파생 값과 요약 숫자 4개 계산 (순수 함수 파일: 불러오기는 타입만)
 */
import type {
  OperatorTodos,
  TodoItem,
} from "../../../api/seoulitOperatorApiTypes";

const MILLISECONDS_PER_DAY = 86_400_000;
// 이번 주 새로 올라온 할 일: 최근 영상 게시일이 기준일 7일 안
export const NEW_THIS_WEEK_DAYS = 7;
// 영상이 이 수 이상인데 비짓서울에 없는 곳
export const MANY_VIDEOS_MINIMUM_COUNT = 5;
// 1년 넘게 수정 안 된 곳
export const OUTDATED_MINIMUM_DAYS = 365;
// 요약 카드 설명 줄에 적는 빠진 언어 수 (많은 순 상위)
export const MISSING_LANGUAGE_SUMMARY_COUNT = 3;

/** 영상 게시일 중 가장 늦은 날 (yyyy-MM-dd, 영상이 없으면 null) */
export function findLatestPublishedOn(item: TodoItem): string | null {
  return item.videos.reduce<string | null>(
    (latest, video) =>
      latest === null || video.publishedOn > latest ? video.publishedOn : latest,
    null,
  );
}

/** 언어별 영상 수, 많은 순 */
export function toLanguageVideoCounts(
  item: TodoItem,
): Array<{ languageCode: string; videoCount: number }> {
  return Object.entries(item.videoCountByLanguage)
    .map(([languageCode, videoCount]) => ({ languageCode, videoCount }))
    .sort((first, second) => second.videoCount - first.videoCount);
}

/** 두 날짜(yyyy-MM-dd) 사이 일수 (earlier 가 더 앞) */
export function countDaysBetween(earlierDate: string, laterDate: string): number {
  return Math.floor(
    (Date.parse(`${laterDate}T00:00:00Z`) - Date.parse(`${earlierDate}T00:00:00Z`)) /
      MILLISECONDS_PER_DAY,
  );
}

/** 마지막 수정일 > 기준일까지 지난 달력 개월 수 (일이 안 찼으면 내림) */
export function countMonthsBetween(earlierDate: string, laterDate: string): number {
  const [earlierYear, earlierMonth, earlierDay] = earlierDate.split("-").map(Number);
  const [laterYear, laterMonth, laterDay] = laterDate.split("-").map(Number);
  const monthGap =
    (laterYear - earlierYear) * 12 + (laterMonth - earlierMonth);
  return Math.max(0, laterDay < earlierDay ? monthGap - 1 : monthGap);
}

export interface TodoSummaryCard {
  summaryKey: string;
  label: string;
  count: number;
  description: string;
  // 번역 빠진 장소 카드만: 빠진 언어별 장소 수, 많은 순 상위 (설명 줄에 "일본어 3 · 중국어(간체) 2"로 적음)
  missingLanguageCounts?: Array<{ languageCode: string; placeCount: number }>;
}

/** 번역 보강 목록 > 빠진 언어별 장소 수 (많은 순, 같으면 코드순) 상위 */
export function countMissingLanguages(
  translateItems: TodoItem[],
): Array<{ languageCode: string; placeCount: number }> {
  const placeCountByLanguage = new Map<string, number>();
  for (const item of translateItems) {
    for (const languageCode of new Set(item.missingLanguages)) {
      placeCountByLanguage.set(languageCode, (placeCountByLanguage.get(languageCode) ?? 0) + 1);
    }
  }
  return [...placeCountByLanguage.entries()]
    .map(([languageCode, placeCount]) => ({ languageCode, placeCount }))
    .sort((first, second) => second.placeCount - first.placeCount || first.languageCode.localeCompare(second.languageCode))
    .slice(0, MISSING_LANGUAGE_SUMMARY_COUNT);
}

// 0건일 때 설명 (할 일이 없는 카드)
export const ALL_CHECKED_DESCRIPTION = "모두 정상 확인됨";

/**
 * 요약 숫자 4개 (기준일 = 분석 기간 끝)
 * 비짓서울 비교를 못 쓰면 그 비교가 필요한 3개는 만들지 않음
 */
export function buildTodoSummaryCards(todos: OperatorTodos): TodoSummaryCard[] {
  const referenceDate = todos.periodEnd;
  const allItems = [
    ...todos.newContent,
    ...todos.verify,
    ...todos.translate,
    ...todos.outdated,
  ];
  const newThisWeekCount = allItems.filter((item) => {
    const latestPublishedOn = findLatestPublishedOn(item);
    return (
      latestPublishedOn !== null &&
      countDaysBetween(latestPublishedOn, referenceDate) <= NEW_THIS_WEEK_DAYS
    );
  }).length;
  const cards: TodoSummaryCard[] = [
    {
      summaryKey: "newThisWeek",
      label: "이번 주 새로 올라온 곳",
      count: newThisWeekCount,
      description: newThisWeekCount === 0 ? "이번 주 새로 올라온 곳 없음" : "최근 영상이 7일 안에 올라온 곳",
    },
  ];
  if (!todos.isVisitSeoulCheckAvailable) {
    return cards;
  }
  const manyVideosNotRegisteredCount = todos.newContent.filter(
    (item) => item.videoCount >= MANY_VIDEOS_MINIMUM_COUNT,
  ).length;
  const outdatedOverYearCount = todos.outdated.filter(
    (item) =>
      item.lastUpdatedOn !== null &&
      countDaysBetween(item.lastUpdatedOn, referenceDate) > OUTDATED_MINIMUM_DAYS,
  ).length;
  cards.push(
    {
      summaryKey: "manyVideosNotRegistered",
      label: "영상 많은데 비짓서울 미등록",
      count: manyVideosNotRegisteredCount,
      description:
        manyVideosNotRegisteredCount === 0
          ? ALL_CHECKED_DESCRIPTION
          : `영상 ${MANY_VIDEOS_MINIMUM_COUNT}개 이상 · 가장 먼저 만들 곳`,
    },
    {
      summaryKey: "translationMissing",
      label: "번역 빠진 장소",
      count: todos.translate.length,
      // 빠진 언어 상위는 화면이 한국어 언어 이름으로 바꿔 적음
      description: todos.translate.length === 0 ? ALL_CHECKED_DESCRIPTION : "번역 보강 대상",
      missingLanguageCounts: countMissingLanguages(todos.translate),
    },
    {
      summaryKey: "outdatedOverYear",
      label: "1년 넘게 수정 안 됨",
      count: outdatedOverYearCount,
      description: outdatedOverYearCount === 0 ? ALL_CHECKED_DESCRIPTION : "정보 오래됨",
    },
  );
  return cards;
}
