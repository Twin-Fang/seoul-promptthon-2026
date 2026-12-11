/**
 * 할 일 목록 거르기·정렬·쪽 나누기 (순수 함수 파일: 불러오기는 타입만)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";
import { toKoreanNeighborhoodName } from "./neighborhoodLabel.ts";
import { findLatestPublishedOn } from "./todoMetrics.ts";

export type TodoListKind = "newContent" | "verify" | "translate" | "outdated";

// videoCount 영상 많은 순, viewCount 조회수 순, recent 최근 영상 순
export type TodoSortKey = "videoCount" | "viewCount" | "recent";

export interface TodoFilter {
  searchText: string;
  // 동네 표시 이름 (표기가 달라도 같은 동네면 하나)
  area: string | null;
  category: string | null;
  // 영상 언어 코드
  language: string | null;
  sortKey: TodoSortKey;
}

export const emptyTodoFilter: TodoFilter = {
  searchText: "",
  area: null,
  category: null,
  language: null,
  sortKey: "videoCount",
};

/** 걸러 둔 조건이 하나라도 있는지 (정렬은 거르기가 아님) */
export function isTodoFilterActive(filter: TodoFilter): boolean {
  return (
    filter.searchText.trim() !== "" ||
    filter.area !== null ||
    filter.category !== null ||
    filter.language !== null
  );
}

/** 항목의 동네 표시 이름 ("Ikseon", "Ikseon-dong" > "익선동"), 없으면 null */
function toAreaName(item: TodoItem): string | null {
  const areaName = toKoreanNeighborhoodName(item.areaHint ?? "");
  return areaName === "" ? null : areaName;
}

function matchesSearchText(item: TodoItem, searchText: string): boolean {
  const searchWord = searchText.trim().toLowerCase();
  if (searchWord === "") {
    return true;
  }
  return [item.displayName, ...item.names, item.areaHint ?? "", toAreaName(item) ?? ""].some((text) =>
    text.toLowerCase().includes(searchWord),
  );
}

export interface TodoFilterOption {
  value: string;
  // 지금 걸린 다른 조건에서 이 값을 고르면 남는 항목 수
  itemCount: number;
}

// 모두 많은 순
export interface TodoFilterOptions {
  areas: TodoFilterOption[];
  categories: TodoFilterOption[];
  languages: TodoFilterOption[];
}

/** 값별 항목 수, 많은 순 (고른 값은 0곳이어도 남겨 해제할 수 있게) */
function countOptions(
  items: TodoItem[],
  selectedValue: string | null,
  toValues: (item: TodoItem) => string[],
): TodoFilterOption[] {
  const itemCountByValue = new Map<string, number>();
  if (selectedValue !== null) {
    itemCountByValue.set(selectedValue, 0);
  }
  for (const value of items.flatMap(toValues)) {
    itemCountByValue.set(value, (itemCountByValue.get(value) ?? 0) + 1);
  }
  return [...itemCountByValue]
    .map(([value, itemCount]) => ({ value, itemCount }))
    .sort((first, second) => second.itemCount - first.itemCount || first.value.localeCompare(second.value, "ko"));
}

/** 거르기 선택지: 자기 조건만 빼고 나머지 조건으로 거른 목록에서 셈 (고르면 0곳이 되는 값은 안 나옴) */
export function buildTodoFilterOptions(items: TodoItem[], filter: TodoFilter): TodoFilterOptions {
  return {
    areas: countOptions(filterTodoItems(items, { ...filter, area: null }), filter.area, (item) => {
      const areaName = toAreaName(item);
      return areaName === null ? [] : [areaName];
    }),
    categories: countOptions(filterTodoItems(items, { ...filter, category: null }), filter.category, (item) =>
      item.category === null ? [] : [item.category],
    ),
    languages: countOptions(filterTodoItems(items, { ...filter, language: null }), filter.language, (item) =>
      Object.keys(item.videoCountByLanguage).filter((languageCode) => item.videoCountByLanguage[languageCode] > 0),
    ),
  };
}

/** 검색어, 동네, 분류, 영상 언어로 거름 (받은 순서 유지) */
export function filterTodoItems(
  items: TodoItem[],
  filter: TodoFilter,
): TodoItem[] {
  return items.filter(
    (item) =>
      matchesSearchText(item, filter.searchText) &&
      (filter.area === null || toAreaName(item) === filter.area) &&
      (filter.category === null || item.category === filter.category) &&
      (filter.language === null ||
        (item.videoCountByLanguage[filter.language] ?? 0) > 0),
  );
}

/** 보여 줄 순서: 고른 기준 내림차순, 같으면 조회수 많은 순 (원본은 그대로) */
export function sortTodoItems(
  items: TodoItem[],
  sortKey: TodoSortKey,
): TodoItem[] {
  const toSortValue = (item: TodoItem): string | number => {
    switch (sortKey) {
      case "videoCount":
        return item.videoCount;
      case "viewCount":
        return item.viewCount;
      case "recent":
        return findLatestPublishedOn(item) ?? "";
    }
  };
  return [...items].sort((first, second) => {
    const firstValue = toSortValue(first);
    const secondValue = toSortValue(second);
    const difference =
      typeof firstValue === "number" && typeof secondValue === "number"
        ? secondValue - firstValue
        : String(secondValue).localeCompare(String(firstValue));
    return difference || second.viewCount - first.viewCount;
  });
}

export interface Page<Item> {
  pageItems: Item[];
  pageCount: number;
  // 범위를 벗어난 쪽 번호는 맞춘 값 (1 ~ pageCount)
  page: number;
}

/** 쪽 나누기: 쪽 번호는 1부터, 마지막 쪽을 넘으면 마지막 쪽 (빈 목록도 1쪽) */
export function paginate<Item>(
  items: Item[],
  page: number,
  pageSize: number,
): Page<Item> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const clampedPage = Math.min(Math.max(1, page), pageCount);
  const startIndex = (clampedPage - 1) * pageSize;
  return {
    pageItems: items.slice(startIndex, startIndex + pageSize),
    pageCount,
    page: clampedPage,
  };
}
