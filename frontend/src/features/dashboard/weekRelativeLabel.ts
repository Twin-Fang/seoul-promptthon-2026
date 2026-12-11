/**
 * 보는 주 > 오늘 기준 이름: 오늘이 든 주 "이번 주", 바로 앞에 끝난 주 "지난주", 그 밖은 이름 없음
 * 순수 함수 파일 (불러오는 파일 없음)
 */

const MILLISECONDS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;

/** 주 기간(yyyy-MM-dd)과 오늘(yyyy-MM-dd) > "이번 주" / "지난주" / null (끝나지 않은 주를 "지난주"로 부르지 않음) */
export function toWeekRelativeLabel(weekStart: string, weekEnd: string, todayText: string): string | null {
  if (weekStart <= todayText && todayText <= weekEnd) return "이번 주";
  const daysSinceWeekEnd =
    (Date.parse(`${todayText}T00:00:00Z`) - Date.parse(`${weekEnd}T00:00:00Z`)) / MILLISECONDS_PER_DAY;
  return daysSinceWeekEnd > 0 && daysSinceWeekEnd <= DAYS_PER_WEEK ? "지난주" : null;
}
