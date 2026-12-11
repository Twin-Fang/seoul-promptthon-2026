/**
 * 할 일 목록 거르기·정렬·쪽 나누기 (순수 함수 파일: 불러오기는 타입만)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";
import { toKoreanAreaName } from "../../../core/areaNames.ts";
import { findLatestPublishedOn } from "./todoMetrics.ts";

export type TodoListKind = "newContent" | "verify" | "translate" | "outdated";

// videoCount 영상 많은 순, viewCount 조회수 순, recent 최근 영상 순
export type TodoSortKey = "videoCount" | "viewCount" | "recent";

export interface TodoFilter {
  searchText: string;
  // 동네 (항목의 areaHint)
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

function matchesSearchText(item: TodoItem, searchText: string): boolean {
  const searchWord = searchText.trim().toLowerCase();
  if (searchWord === "") {
    return true;
  }
  // 지역은 원래 값과 한국어 표시 이름 둘 다로 찾음
  const areaTexts =
    item.areaHint === null ? [] : [item.areaHint, toKoreanAreaName(item.areaHint)];
  return [item.displayName, ...item.names, ...areaTexts].some((text) =>
    text.toLowerCase().includes(searchWord),
  );
}

export interface TodoFilterOptions {
  // 많이 나온 순
  areas: string[];
  categories: string[];
  // 언어 코드와 그 언어 영상이 있는 항목 수 (많은 순)
  languages: Array<{ languageCode: string; itemCount: number }>;
}

function toCodesByCount(itemCountByCode: Map<string, number>): string[] {
  return [...itemCountByCode]
    .sort(
      ([firstCode, firstCount], [secondCode, secondCount]) =>
        secondCount - firstCount || firstCode.localeCompare(secondCode, "ko"),
    )
    .map(([code]) => code);
}

/** 거르기 선택지: 이 목록에 실제로 있는 동네, 분류, 영상 언어만 */
export function buildTodoFilterOptions(items: TodoItem[]): TodoFilterOptions {
  const itemCountByArea = new Map<string, number>();
  const itemCountByCategory = new Map<string, number>();
  const itemCountByLanguage = new Map<string, number>();
  for (const item of items) {
    if (item.areaHint !== null && item.areaHint.trim() !== "") {
      itemCountByArea.set(item.areaHint, (itemCountByArea.get(item.areaHint) ?? 0) + 1);
    }
    if (item.category !== null) {
      itemCountByCategory.set(
        item.category,
        (itemCountByCategory.get(item.category) ?? 0) + 1,
      );
    }
    for (const [languageCode, videoCount] of Object.entries(
      item.videoCountByLanguage,
    )) {
      if (videoCount > 0) {
        itemCountByLanguage.set(
          languageCode,
          (itemCountByLanguage.get(languageCode) ?? 0) + 1,
        );
      }
    }
  }
  return {
    areas: toCodesByCount(itemCountByArea),
    categories: toCodesByCount(itemCountByCategory),
    languages: toCodesByCount(itemCountByLanguage).map((languageCode) => ({
      languageCode,
      itemCount: itemCountByLanguage.get(languageCode) ?? 0,
    })),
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
      (filter.area === null || item.areaHint === filter.area) &&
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

/** 칩 줄에 보일 선택지: 접힌 상태면 앞쪽 limit 개 (고른 값이 접혀 있으면 함께 보임) */
export function pickVisibleFilterOptions<Option extends { value: string }>(
  options: readonly Option[],
  selectedValue: string,
  limit: number,
  isExpanded: boolean,
): Option[] {
  if (isExpanded || options.length <= limit) {
    return [...options];
  }
  return options.filter(
    (option, optionIndex) => optionIndex < limit || option.value === selectedValue,
  );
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
