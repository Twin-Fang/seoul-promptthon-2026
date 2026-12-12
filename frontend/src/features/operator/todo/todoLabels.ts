/**
 * 할 일 목록 4개의 표시 문구 단일 지점 (이름, 아이콘, 한 줄 설명, 빈 목록 문구)
 */
import type { IconName } from "../../../design/components/Icon";
import type { TodoListKind } from "./todoFilter.ts";

// 메뉴와 탭 순서 (바로 처리할 일 먼저, 확인할 일은 마지막)
export const todoListKinds: readonly TodoListKind[] = [
  "newContent",
  "translate",
  "outdated",
  "verify",
];

// 비짓서울과 비교하는 기능을 못 쓸 때 보여 주는 목록 (실재 확인만으로 고른 목록)
const KINDS_WITHOUT_VISIT_SEOUL_CHECK: readonly TodoListKind[] = ["verify"];

/** 비교 기능을 쓸 수 있으면 4목록 모두, 못 쓰면 장소 확인만 */
export function toVisibleTodoKinds(isVisitSeoulCheckAvailable: boolean): readonly TodoListKind[] {
  return isVisitSeoulCheckAvailable ? todoListKinds : KINDS_WITHOUT_VISIT_SEOUL_CHECK;
}

export const todoListLabelByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들기",
  verify: "장소 확인",
  translate: "번역 보강",
  outdated: "정보 오래됨",
};

// 목록 종류 > 아이콘 (메뉴와 탭 공통)
export const todoListIconNameByKind: Record<TodoListKind, IconName> = {
  newContent: "video",
  verify: "search",
  translate: "globe",
  outdated: "calendar",
};

// 한눈에 보기 "먼저 할 일" 줄의 짧은 종류 이름
export const todoListShortLabelByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들기",
  verify: "확인",
  translate: "번역",
  outdated: "갱신",
};

export const todoListHintByKind: Record<TodoListKind, string> = {
  newContent:
    "영상에는 여러 번 나오는데 비짓서울에서 찾지 못한 곳입니다. 영상 수가 많은 순을 기본으로 보여 줍니다.",
  verify: "영상에는 나오지만 실제로 있는 곳인지 확인되지 않은 곳입니다.",
  translate: "비짓서울에는 있지만 영상이 나오는 언어의 안내가 없는 곳입니다.",
  outdated: "비짓서울에 있지만 정보를 고친 지 오래된 곳입니다.",
};

export const todoListEmptyTextByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들 콘텐츠가 올라온 곳이 없습니다.",
  verify: "확인할 장소가 없습니다.",
  translate: "번역을 보강할 곳이 없습니다.",
  outdated: "정보가 오래된 곳이 없습니다.",
};

// 표 마지막 열 머리글 (목록마다 다름)
export const todoLastColumnHeaderByKind: Record<TodoListKind, string> = {
  newContent: "근거",
  verify: "근거",
  translate: "빠진 언어",
  outdated: "마지막 수정",
};
