/**
 * 뜨는 지역 화면의 순수 함수: 기준 문장, 배수·비율 글, 지도에 그릴 지역, 첫 화면 요약 지역, 지역의 할 일 찾기
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type {
  OperatorTodos,
  TodoItem,
  TrendArea,
} from "@/api/seoulitOperatorApiTypes";

export type AreaTodoKind = "newContent" | "verify" | "translate" | "outdated";

// 4목록 순서 (지역 상세에 보여 주는 순서)
const AREA_TODO_KINDS: readonly AreaTodoKind[] = [
  "newContent",
  "verify",
  "translate",
  "outdated",
];
// 첫 화면 "떠오르는 지역" 목록에 보여 줄 지역 수
const SUMMARY_AREA_COUNT = 4;

/** 떠오르는 곳 기준 문장 */
export function toRisingCriterionSentence(
  minimumVideoCount: number,
  risingMultiple: number,
): string {
  return `영상이 ${minimumVideoCount}개 이상이고, 쇼츠 비율이 실태조사 방문율의 ${risingMultiple}배 이상이면 떠오르는 곳으로 봅니다.`;
}

/** 배수 > "2.8배" */
export function toMultipleText(multiple: number): string {
  return `${multiple.toFixed(1)}배`;
}

/** 비율(%) > "14.5%" */
export function toPercentText(percent: number): string {
  return `${percent.toFixed(1)}%`;
}

/** 지도에 그릴 지역: 영상이 1개 이상인 지역만 */
export function toMapAreas(areas: readonly TrendArea[]): TrendArea[] {
  return areas.filter((area) => area.videoCount >= 1);
}

/** 첫 화면 요약: 떠오르는 곳이 먼저, 같은 무리에서는 배수 높은 순(같으면 영상 많은 순), 최대 4곳 */
export function toSummaryAreas(areas: readonly TrendArea[]): TrendArea[] {
  return [...areas]
    .sort(
      (first, second) =>
        Number(second.isRising) - Number(first.isRising) ||
        second.multiple - first.multiple ||
        second.videoCount - first.videoCount,
    )
    .slice(0, SUMMARY_AREA_COUNT);
}

export interface AreaTodoEntry {
  kind: AreaTodoKind;
  item: TodoItem;
}

/** 지역의 장소(placeKeys)에 해당하는 할 일: 4목록 순서대로 */
export function findAreaTodoEntries(
  todos: OperatorTodos,
  placeKeys: readonly string[],
): AreaTodoEntry[] {
  const placeKeySet = new Set(placeKeys);
  return AREA_TODO_KINDS.flatMap((kind) =>
    todos[kind]
      .filter((item) => placeKeySet.has(item.placeKey))
      .map((item) => ({ kind, item })),
  );
}
