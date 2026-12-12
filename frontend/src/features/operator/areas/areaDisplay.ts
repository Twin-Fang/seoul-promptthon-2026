/**
 * 뜨는 지역 화면의 순수 함수: 설명 글, 정렬·순위, 분류 필터, 주별 합, 장소 상태, 선 그래프 좌표
 * 순수 함수 파일 (타입과 순수 함수 파일 areaGrowth 외에 불러오지 않음)
 */
import type {
  AreaPlace,
  OperatorTodos,
  TodoItem,
  TrendArea,
} from "@/api/seoulitOperatorApiTypes";
import { isNewlyAppeared, SMALL_SAMPLE_RECENT_VIDEO_COUNT } from "./areaGrowth.ts";

export type AreaTodoKind = "newContent" | "verify" | "translate" | "outdated";

// 4목록 순서 (지역의 할 일·장소 상태를 찾는 순서)
const AREA_TODO_KINDS: readonly AreaTodoKind[] = [
  "newContent",
  "verify",
  "translate",
  "outdated",
];
// 급상승 순위 칩에 보여 줄 지역 수
const RANKING_AREA_COUNT = 4;
// 장소가 어느 할 일 목록에도 없을 때의 상태 이름
export const NO_ISSUE_STATUS_LABEL = "정상 확인됨";
// 새로 등장 칩에 올리는 최소 영상 수와 칩 수 (표본이 너무 적은 지역은 뺌)
const NEWLY_APPEARED_MINIMUM_VIDEO_COUNT = 3;

/** 머리 설명: 최근 4주가 이전 4주의 N배 이상 늘어난 곳을 찾는다는 뜻 */
export function toAreasSubtitle(risingMultiple: number): string {
  return `영상에 나온 장소를 지역별로 모아, 최근 4주가 이전 4주보다 ${risingMultiple}배 이상 늘어난 곳을 찾습니다`;
}

/** 급상승과 표본이 충분한 감소만 표에서 강조 */
export function toGrowthIndicator(area: TrendArea): "up" | "down" | "none" {
  if (area.isRising) return "up";
  const isDropped = area.recentVideoCount < area.previousVideoCount && area.recentVideoCount >= SMALL_SAMPLE_RECENT_VIDEO_COUNT;
  return isDropped ? "down" : "none";
}

/** 새로 등장 칩 대상인가: 이전 4주 0 + 최근 4주가 표본 기준 이상 */
export function isNewlyAppearedForRanking(area: TrendArea): boolean {
  return isNewlyAppeared(area) && area.recentVideoCount >= NEWLY_APPEARED_MINIMUM_VIDEO_COUNT;
}

/** 지도에 그릴 지역: 영상이 1개 이상인 지역만 */
export function toMapAreas(areas: readonly TrendArea[]): TrendArea[] {
  return areas.filter((area) => area.videoCount >= 1);
}

/** 급상승 지역 순위: 급상승만, 배수 높은 순(같으면 영상 수·지역 이름 순), 기본 최대 4곳 */
export function toRisingRanking(areas: readonly TrendArea[], limit: number = RANKING_AREA_COUNT): TrendArea[] {
  return areas
    .filter((area) => area.isRising)
    .sort(
      (first, second) =>
        second.multiple - first.multiple || second.videoCount - first.videoCount || first.name.localeCompare(second.name, "ko"),
    )
    .slice(0, limit);
}

/** 새로 등장 지역 순위: 이전 4주 0이고 최근 4주 3개 이상, 최근 영상 많은 순, 기본 최대 4곳 */
export function toNewlyAppearedRanking(areas: readonly TrendArea[], limit: number = RANKING_AREA_COUNT): TrendArea[] {
  return areas
    .filter(isNewlyAppearedForRanking)
    .sort((first, second) => second.recentVideoCount - first.recentVideoCount || second.videoCount - first.videoCount || first.name.localeCompare(second.name, "ko"))
    .slice(0, limit);
}

/** 전체 지역 표 순서: 급상승이 먼저, 같은 무리에서는 배수 높은 순(같으면 영상 많은 순) */
export function toOverviewOrder(areas: readonly TrendArea[]): TrendArea[] {
  return [...areas].sort(
    (first, second) =>
      Number(second.isRising) - Number(first.isRising) ||
      second.multiple - first.multiple ||
      second.videoCount - first.videoCount ||
      first.name.localeCompare(second.name, "ko"),
  );
}

/** 처음 고를 지역: 급상승 1위, 없으면 영상이 가장 많은 곳 */
export function pickDefaultArea(areas: readonly TrendArea[]): TrendArea | null {
  return toRisingRanking(areas)[0] ?? toOverviewOrder(areas)[0] ?? null;
}

/** 지역들의 분류 이름: 영상이 많은 분류가 앞 */
export function collectCategoryNames(areas: readonly TrendArea[]): string[] {
  const videoCountByCategory = new Map<string, number>();
  for (const area of areas) {
    for (const [categoryName, count] of Object.entries(area.categoryVideoCounts)) {
      videoCountByCategory.set(
        categoryName,
        (videoCountByCategory.get(categoryName) ?? 0) + count,
      );
    }
  }
  return [...videoCountByCategory.entries()]
    .sort((first, second) => second[1] - first[1])
    .map(([categoryName]) => categoryName);
}

/** 분류를 고르면 그 분류의 영상 수, 고르지 않으면(null) 지역 전체 영상 수 */
export function toCategoryVideoCount(
  area: TrendArea,
  categoryName: string | null,
): number {
  return categoryName === null
    ? area.videoCount
    : (area.categoryVideoCounts[categoryName] ?? 0);
}

/** 대표 분류는 양수인 분류만 뽑고 동률이면 이름으로 순서를 고정한다. */
export function toTopAreaCategory(area: TrendArea): [string, number] | undefined {
  return Object.entries(area.categoryVideoCounts)
    .filter(([, count]) => count > 0)
    .sort(([firstName, firstCount], [secondName, secondCount]) =>
      secondCount - firstCount || firstName.localeCompare(secondName, "ko")
    )[0];
}

/** 대표 장소를 분류로 거르기 (null 이면 전체, 분류가 없는 장소는 "기타") */
export function filterPlacesByCategory(
  places: readonly AreaPlace[],
  categoryName: string | null,
): AreaPlace[] {
  return categoryName === null
    ? [...places]
    : places.filter((place) => (place.category ?? "기타") === categoryName);
}

/** 주별 합: 지역마다 8주 영상 수를 같은 주끼리 더함 (오래된 주부터) */
export function toWeeklyTotals(areas: readonly TrendArea[]): number[] {
  const weekCount = Math.max(0, ...areas.map((area) => area.weeklyVideoCounts.length));
  return Array.from({ length: weekCount }, (_, weekIndex) =>
    areas.reduce((total, area) => total + (area.weeklyVideoCounts[weekIndex] ?? 0), 0),
  );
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

export const placeStatusLabelByKind: Record<AreaTodoKind, string> = {
  newContent: "비짓서울 미등록",
  verify: "장소 확인 필요",
  translate: "비짓서울 번역 필요",
  outdated: "비짓서울 정보 오래됨",
};

/** 같은 이름으로 합친 장소(placeKeys) 중 처음 나오는 할 일 (어느 목록에도 없으면 null) */
export function findPlaceTodoEntry(
  todos: OperatorTodos,
  placeKeys: readonly string[],
): AreaTodoEntry | null {
  for (const placeKey of placeKeys) {
    const [firstEntry] = findAreaTodoEntries(todos, [placeKey]);
    if (firstEntry !== undefined) {
      return firstEntry;
    }
  }
  return null;
}

export interface LinePoint {
  x: number;
  y: number;
}

/** 주별 영상 수 > 선 그래프 좌표 (0이 아래, 가장 큰 값이 위쪽 여백 아래, 한 점이면 가운데) */
export function toLinePoints(
  counts: readonly number[],
  width: number,
  height: number,
  padding: number,
): LinePoint[] {
  const maximum = Math.max(...counts, 1);
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  return counts.map((count, index) => ({
    x: padding + (counts.length === 1 ? innerWidth / 2 : (innerWidth * index) / (counts.length - 1)),
    y: padding + innerHeight * (1 - count / maximum),
  }));
}
