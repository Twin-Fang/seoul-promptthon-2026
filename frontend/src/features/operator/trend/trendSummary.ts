/**
 * 한눈에 보기 계산: 핵심 숫자, 먼저 할 일, 뜨는 지역
 * 순수 함수 파일 (타입과 순수 함수 파일 외에 불러오지 않음)
 */
import type {
  OperatorAreas,
  OperatorTodos,
  TodoItem,
  TrendArea,
} from "@/api/seoulitOperatorApiTypes";
import { toMapAreas, toNewlyAppearedRanking, toRisingRanking } from "../areas/areaDisplay.ts";
import { sortTodoItems, type TodoListKind } from "../todo/todoFilter.ts";
import { toVisibleTodoKinds } from "../todo/todoLabels.ts";

// 한눈에 보기에 보이는 먼저 할 일 수, 뜨는 지역 수
export const PRIORITY_TODO_LIMIT = 5;
export const TRENDING_AREA_LIMIT = 5;
// 같은 영상 수일 때 앞세우는 종류 순서: 새로 만들기 > 번역 > 확인 > 갱신
const PRIORITY_KIND_ORDER: readonly TodoListKind[] = ["newContent", "translate", "verify", "outdated"];

export interface TrendKeyNumbers {
  videoCount: number;
  todoCount: number;
  // 뜨는 지역(급상승 + 새로 등장, 아래 목록과 같은 기준)을 아직 못 불러왔거나 쓸 수 없으면 null
  trendingAreaCount: number | null;
  risingAreaCount: number | null;
  newlyAppearedAreaCount: number | null;
  // 영상에 나왔지만 비짓서울에 없는 곳
  missingFromVisitSeoulCount: number;
}

/** 4목록 건수 합 (사이드바 배지와 첫 화면 숫자가 같은 값을 씀) */
export function countTodos(todos: OperatorTodos): number {
  return todos.newContent.length + todos.verify.length + todos.translate.length + todos.outdated.length;
}

/** 할 일·뜨는 지역 > 핵심 숫자 4개 (할 일 = 새로 만들기·확인·번역·갱신 4목록 합) */
export function toTrendKeyNumbers(
  todos: OperatorTodos,
  areas: OperatorAreas | null,
): TrendKeyNumbers {
  return {
    videoCount: todos.totalVideoCount,
    todoCount: countTodos(todos),
    ...toTrendingAreaCounts(areas),
    missingFromVisitSeoulCount: todos.newContent.length,
  };
}

/** 뜨는 지역 수: 급상승 + 새로 등장 전체 (한눈에 보기 목록 5곳의 제한과 상관없이, 목록과 같은 기준) */
export function toTrendingAreaCounts(
  areas: OperatorAreas | null,
): Pick<TrendKeyNumbers, "trendingAreaCount" | "risingAreaCount" | "newlyAppearedAreaCount"> {
  if (areas === null || !areas.isAvailable) {
    return { trendingAreaCount: null, risingAreaCount: null, newlyAppearedAreaCount: null };
  }
  const mapAreas = toMapAreas(areas.areas);
  const risingAreaCount = toRisingRanking(mapAreas, mapAreas.length).length;
  const newlyAppearedAreaCount = toNewlyAppearedRanking(mapAreas, mapAreas.length).length;
  return { trendingAreaCount: risingAreaCount + newlyAppearedAreaCount, risingAreaCount, newlyAppearedAreaCount };
}

export interface PriorityTodo {
  kind: TodoListKind;
  item: TodoItem;
}

/**
 * 먼저 할 일: 보이는 목록들을 한데 모아 할 일 화면과 같은 정렬(영상 많은 순, 같으면 조회수 순)로 위에서 limit 곳
 * 한 장소가 여러 목록에 있으면 앞선 종류로 한 번만
 */
export function toPriorityTodos(
  todos: OperatorTodos,
  limit: number = PRIORITY_TODO_LIMIT,
): PriorityTodo[] {
  const kindByPlaceKey = new Map<string, TodoListKind>();
  const items: TodoItem[] = [];
  for (const kind of PRIORITY_KIND_ORDER.filter((orderedKind) => toVisibleTodoKinds(todos.isVisitSeoulCheckAvailable).includes(orderedKind))) {
    for (const item of todos[kind]) {
      if (kindByPlaceKey.has(item.placeKey)) continue;
      kindByPlaceKey.set(item.placeKey, kind);
      items.push(item);
    }
  }
  return sortTodoItems(items, "videoCount")
    .slice(0, limit)
    .map((item) => ({ kind: kindByPlaceKey.get(item.placeKey) as TodoListKind, item }));
}

/**
 * 뜨는 지역: 급상승(서버 기준) 먼저, 모자라면 새로 등장(이전 4주 0)으로 채움 (지역 분석 화면 순위와 같은 기준)
 * 새로 등장은 급상승으로 세지 않고 줄마다 "새로 등장"으로 구분해 보임
 */
export function toTrendingAreas(
  areas: OperatorAreas | null,
  limit: number = TRENDING_AREA_LIMIT,
): TrendArea[] {
  if (areas === null || !areas.isAvailable) return [];
  const mapAreas = toMapAreas(areas.areas);
  return [...toRisingRanking(mapAreas, limit), ...toNewlyAppearedRanking(mapAreas, limit)].slice(0, limit);
}

/** 뜨는 지역이 없을 때 대신 보이는 지역: 최근 8주 영상이 많이 나온 순(같으면 이름 순), 영상 0개인 지역 제외 */
export function toMostFeaturedAreas(
  areas: OperatorAreas | null,
  limit: number = TRENDING_AREA_LIMIT,
): TrendArea[] {
  if (areas === null || !areas.isAvailable) return [];
  return toMapAreas(areas.areas)
    .sort((first, second) => second.videoCount - first.videoCount || first.name.localeCompare(second.name, "ko"))
    .slice(0, limit);
}

/** 뜨는 지역 카드가 보일 상태: loading 불러오는 중, failed 요청 실패(값이 없을 때만), unavailable 데이터 서버 답 없음, ready 값 있음 */
export type TrendingAreaCardStatus = "loading" | "failed" | "unavailable" | "ready";

export function toTrendingAreaCardStatus(areas: OperatorAreas | null, hasError: boolean): TrendingAreaCardStatus {
  if (areas === null) return hasError ? "failed" : "loading";
  return areas.isAvailable ? "ready" : "unavailable";
}
