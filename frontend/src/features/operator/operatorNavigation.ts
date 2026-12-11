/**
 * 운영자 화면 이동 관련: 사이드바 화면 종류, 주소(?view=)에서 화면 읽기
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

export type OperatorView = "trend" | "todo" | "areas" | "analysis" | "tools";

const OPERATOR_VIEWS: readonly OperatorView[] = [
  "trend",
  "todo",
  "areas",
  "analysis",
  "tools",
];
// 없앤 화면의 예전 주소 값 > 가까운 화면 (북마크가 첫 화면으로 떨어지지 않게)
const RETIRED_VIEW_QUERY_VALUES: Readonly<Record<string, OperatorView>> = {
  legacy: "analysis",
  operations: "tools",
  settings: "tools",
  news: "trend",
  festivals: "areas",
};
// 첫 화면 "한눈에 보기" (주소·내부 값은 예전 이름 그대로 trend, 북마크 유지)
const FIRST_VIEW: OperatorView = "trend";
const VIEW_QUERY_NAME = "view";
// 예전 리포트 링크(/admin?weekStart=yyyy-MM-dd)의 주 시작일 쿼리 이름
const LEGACY_REPORT_QUERY_NAME = "weekStart";

/** 화면이 주간 리포트(주 이동)를 쓰는지 */
export function isWeeklyReportView(view: OperatorView): boolean {
  return view === "analysis" || view === "tools";
}

/** 주소 쿼리 > 화면: ?view= 가 있으면 그 화면(없앤 값은 가까운 화면, 모르는 값은 한눈에 보기), ?weekStart= 만 있으면 콘텐츠 분석 */
export function readOperatorView(search: string): OperatorView {
  const queryParameters = new URLSearchParams(search);
  const requestedView = queryParameters.get(VIEW_QUERY_NAME);
  if (requestedView !== null) {
    return (
      OPERATOR_VIEWS.find((view) => view === requestedView) ??
      (Object.hasOwn(RETIRED_VIEW_QUERY_VALUES, requestedView)
        ? RETIRED_VIEW_QUERY_VALUES[requestedView]
        : undefined) ??
      FIRST_VIEW
    );
  }
  return queryParameters.has(LEGACY_REPORT_QUERY_NAME) ? "analysis" : FIRST_VIEW;
}

/** 화면 > 주소 쿼리 (한눈에 보기는 쿼리 없음, 주 시작일은 콘텐츠 분석·수집·연동에서만 덧붙임) */
export function toOperatorViewSearch(
  view: OperatorView,
  weekStart: string | null = null,
): string {
  if (view === FIRST_VIEW) {
    return "";
  }
  const weekQuery =
    weekStart !== null && isWeeklyReportView(view)
      ? `&${LEGACY_REPORT_QUERY_NAME}=${weekStart}`
      : "";
  return `?${VIEW_QUERY_NAME}=${view}${weekQuery}`;
}

export interface OperatorMenuEntry {
  view: OperatorView;
  label: string;
}

// 사이드바 메뉴 순서: 한눈에 보기 > 할 일 > 뜨는 지역 > 콘텐츠 분석 > 수집·연동
export const operatorMenuEntries: readonly OperatorMenuEntry[] = [
  { view: "trend", label: "한눈에 보기" },
  { view: "todo", label: "할 일" },
  { view: "areas", label: "뜨는 지역" },
  { view: "analysis", label: "콘텐츠 분석" },
  { view: "tools", label: "수집·연동" },
];
