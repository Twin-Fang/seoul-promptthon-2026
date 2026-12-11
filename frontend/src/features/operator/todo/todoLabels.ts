/**
 * 할 일 목록 4개의 표시 문구 단일 지점 (이름, 한 줄 설명, 빈 목록 문구)
 */
import type { TodoListKind } from "./todoFilter.ts";

export const todoListKinds: readonly TodoListKind[] = [
  "newContent",
  "verify",
  "translate",
  "outdated",
];

export const todoListLabelByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들기",
  verify: "확인 필요",
  translate: "번역 보강",
  outdated: "정보 오래됨",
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
  verify: "확인이 필요한 곳이 없습니다.",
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
