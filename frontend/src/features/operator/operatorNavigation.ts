/**
 * 운영자 화면 이동 관련: 사이드바 메뉴 구성, 주소(?view=, ?list=)에서 화면과 할 일 목록 읽기
 * 순수 함수 파일 (문구·목록 종류 외에는 불러오지 않음)
 */
import type { TodoListKind } from "./todo/todoFilter.ts";
import { todoListKinds, todoListLabelByKind } from "./todo/todoLabels.ts";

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
// 할 일 화면에서 보는 목록의 쿼리 이름 (없으면 새로 만들기)
const TODO_LIST_QUERY_NAME = "list";
const FIRST_TODO_KIND: TodoListKind = "newContent";
// 예전 리포트 링크(/admin?weekStart=yyyy-MM-dd)의 주 시작일 쿼리 이름
const LEGACY_REPORT_QUERY_NAME = "weekStart";

/** 화면이 주간 리포트(주 이동)를 쓰는지 */
export function isWeeklyReportView(view: OperatorView): boolean {
  return view === "analysis" || view === "tools";
}

/** 주소 쿼리 > 화면: ?view= 가 있으면 그 화면(없앤 값은 가까운 화면, 모르는 값은 한눈에 보기), ?weekStart= 만 있으면 쇼츠 분석 */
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

/** 주소 쿼리 > 할 일 목록 종류 (없거나 모르는 값은 새로 만들기) */
export function readTodoListKind(search: string): TodoListKind {
  const requestedKind = new URLSearchParams(search).get(TODO_LIST_QUERY_NAME);
  return todoListKinds.find((kind) => kind === requestedKind) ?? FIRST_TODO_KIND;
}

/** 할 일 목록 종류 > 주소 쿼리 (새로 만들기는 기존 주소 그대로) */
export function toTodoListSearch(kind: TodoListKind): string {
  const viewSearch = toOperatorViewSearch("todo");
  return kind === FIRST_TODO_KIND ? viewSearch : `${viewSearch}&${TODO_LIST_QUERY_NAME}=${kind}`;
}

/** 화면 > 주소 쿼리 (한눈에 보기는 쿼리 없음, 주 시작일은 쇼츠 분석·관리 설정에서만 덧붙임) */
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
  // 할 일 화면의 목록 메뉴만 있음
  todoKind?: TodoListKind;
}

export interface OperatorMenuGroup {
  // 묶음 이름 (첫 화면처럼 혼자인 메뉴는 null)
  title: string | null;
  entries: readonly OperatorMenuEntry[];
}

export const VISIT_SEOUL_CONTENT_TITLE = "비짓서울 콘텐츠";

// 사이드바 메뉴: 한눈에 보기 > 비짓서울 콘텐츠(할 일 목록 4개) > 쇼츠 동향
export const operatorMenuGroups: readonly OperatorMenuGroup[] = [
  { title: null, entries: [{ view: "trend", label: "한눈에 보기" }] },
  {
    title: VISIT_SEOUL_CONTENT_TITLE,
    entries: todoListKinds.map((todoKind) => ({
      view: "todo",
      label: todoListLabelByKind[todoKind],
      todoKind,
    })),
  },
  {
    title: "쇼츠 동향",
    entries: [
      { view: "areas", label: "지역 분석" },
      { view: "analysis", label: "쇼츠 분석" },
    ],
  },
];

// 사이드바 맨 아래: 담당자만 쓰는 메뉴
export const operatorSettingsMenuEntry: OperatorMenuEntry = { view: "tools", label: "관리 설정" };
