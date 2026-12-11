/**
 * 할 일 목록 거르기·정렬·쪽 나누기 (순수 함수 파일: 불러오기는 타입만)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";

export type TodoListKind = "newContent" | "verify" | "translate" | "outdated";

export interface TodoFilter {
  searchText: string;
  // 동네 (항목의 areaHint)
  area: string | null;
  category: string | null;
  // 번역 보강은 비짓서울에 빠진 언어, 그 밖의 목록은 영상 언어
  language: string | null;
  // 등록 여부: 비짓서울 새 소식에 같은 이름이 올라왔는지
  registered: "all" | "yes" | "no";
}

export const emptyTodoFilter: TodoFilter = {
  searchText: "",
  area: null,
  category: null,
  language: null,
  registered: "all",
};

/** 걸러 둔 조건이 하나라도 있는지 */
export function isTodoFilterActive(filter: TodoFilter): boolean {
  return (
    filter.searchText.trim() !== "" ||
    filter.area !== null ||
    filter.category !== null ||
    filter.language !== null ||
    filter.registered !== "all"
  );
}

function matchesLanguage(
  item: TodoItem,
  kind: TodoListKind,
  languageCode: string,
): boolean {
  return kind === "translate"
    ? item.missingLanguages.includes(languageCode)
    : (item.videoCountByLanguage[languageCode] ?? 0) > 0;
}

function matchesSearchText(item: TodoItem, searchText: string): boolean {
  const searchWord = searchText.trim().toLowerCase();
  if (searchWord === "") {
    return true;
  }
  return [item.displayName, ...item.names, item.areaHint ?? ""].some((text) =>
    text.toLowerCase().includes(searchWord),
  );
}

export interface TodoFilterOptions {
  areas: string[];
  categories: string[];
  // 언어 코드와 그 언어가 걸리는 항목 수 (많은 순)
  languages: Array<{ languageCode: string; itemCount: number }>;
}

/** 거르기 선택지: 이 목록에 실제로 있는 동네, 분류와 언어만 */
export function buildTodoFilterOptions(
  items: TodoItem[],
  kind: TodoListKind,
): TodoFilterOptions {
  const areas = new Set<string>();
  const categories = new Set<string>();
  const itemCountByLanguage = new Map<string, number>();
  for (const item of items) {
    if (item.areaHint !== null && item.areaHint.trim() !== "") {
      areas.add(item.areaHint);
    }
    if (item.category !== null) {
      categories.add(item.category);
    }
    const languageCodes =
      kind === "translate"
        ? item.missingLanguages
        : Object.keys(item.videoCountByLanguage);
    for (const languageCode of languageCodes) {
      if (matchesLanguage(item, kind, languageCode)) {
        itemCountByLanguage.set(
          languageCode,
          (itemCountByLanguage.get(languageCode) ?? 0) + 1,
        );
      }
    }
  }
  return {
    areas: [...areas].sort((first, second) => first.localeCompare(second, "ko")),
    categories: [...categories].sort(),
    languages: [...itemCountByLanguage]
      .map(([languageCode, itemCount]) => ({ languageCode, itemCount }))
      .sort((first, second) => second.itemCount - first.itemCount),
  };
}

/** 목록 종류에 맞춰 검색어, 동네, 분류, 언어, 등록 여부로 거름 (받은 순서 유지) */
export function filterTodoItems(
  items: TodoItem[],
  kind: TodoListKind,
  filter: TodoFilter,
): TodoItem[] {
  return items.filter(
    (item) =>
      matchesSearchText(item, filter.searchText) &&
      (filter.area === null || item.areaHint === filter.area) &&
      (filter.category === null || item.category === filter.category) &&
      (filter.language === null ||
        matchesLanguage(item, kind, filter.language)) &&
      (filter.registered === "all" ||
        item.isRegistered === (filter.registered === "yes")),
  );
}

/** 보여 줄 순서: 조회수 많은 순, 정보가 오래된 곳은 마지막 수정일이 오래된 순 (원본은 그대로) */
export function sortTodoItems(
  items: TodoItem[],
  kind: TodoListKind,
): TodoItem[] {
  if (kind === "outdated") {
    return [...items].sort((first, second) =>
      (first.lastUpdatedOn ?? "").localeCompare(second.lastUpdatedOn ?? ""),
    );
  }
  return [...items].sort((first, second) => second.viewCount - first.viewCount);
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
