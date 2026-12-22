/**
 * 대시보드 이동 관련: 보조 내비 구역, 리포트 링크의 주 시작일 쿼리, 오늘 날짜
 */

// 리포트 링크의 주 시작일 쿼리 이름 (/admin?weekStart=yyyy-MM-dd)
export const WEEK_START_QUERY_NAME = "weekStart";
const WEEK_START_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// 보조 내비 구역 9개
export const sectionLinks = [
  { sectionId: "summary", label: "요약" },
  { sectionId: "places", label: "관심 장소" },
  { sectionId: "themes", label: "주제" },
  { sectionId: "cost", label: "처리 비용" },
  { sectionId: "saved", label: "하트" },
  { sectionId: "evaluation", label: "평가" },
  { sectionId: "engine", label: "엔진" },
  { sectionId: "prompts", label: "프롬프트" },
  { sectionId: "integration", label: "연동" },
];

/** 주소의 ?weekStart=yyyy-MM-dd (리포트 링크로 들어온 경우), 없거나 모양이 다르면 null */
export function readWeekStartFromLocation(): string | null {
  const weekStart = new URLSearchParams(window.location.search).get(
    WEEK_START_QUERY_NAME,
  );
  return weekStart !== null && WEEK_START_PATTERN.test(weekStart)
    ? weekStart
    : null;
}

/** 오늘 날짜 (yyyy-MM-dd, 서울 시간): 다음 주 이동 한계 */
export function toSeoulDateText(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(date);
}
