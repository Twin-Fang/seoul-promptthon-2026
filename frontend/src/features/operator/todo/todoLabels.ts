/**
 * 할 일 목록 4개의 표시 문구 단일 지점 (이름, 한 줄 설명, 빈 목록 문구)
 */
import type { TodoListKind } from "./todoFilter";

export const todoListKinds: readonly TodoListKind[] = [
  "newContent",
  "verify",
  "translate",
  "outdated",
];

export const todoListLabelByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들 콘텐츠",
  verify: "확인 필요",
  translate: "번역 보강",
  outdated: "정보가 오래된 곳",
};

export const todoListHintByKind: Record<TodoListKind, string> = {
  newContent: "영상에 나오는데 비짓서울에 없는 곳",
  verify: "실제로 있는 곳인지 확인되지 않음",
  translate: "영상에 나오는데 언어판이 없음",
  outdated: "비짓서울 정보를 고친 지 오래됨",
};

export const todoListEmptyTextByKind: Record<TodoListKind, string> = {
  newContent: "새로 만들 콘텐츠가 올라온 곳이 없습니다.",
  verify: "확인이 필요한 곳이 없습니다.",
  translate: "번역을 보강할 곳이 없습니다.",
  outdated: "정보가 오래된 곳이 없습니다.",
};
