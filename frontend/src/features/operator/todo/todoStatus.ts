/**
 * 비짓서울 상태 칩 계산 (순수 함수 파일: 불러오기는 타입만)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";
import type { RelatedContentView } from "./relatedContentQueue.ts";
import type { TodoListKind } from "./todoFilter.ts";

// none 미등록, candidate 후보 있음, registered 등록됨, needsVerification 장소 확인 필요, translate 번역 필요, outdated 정보 오래됨, checking 후보 확인 중
export type TodoStatus =
  | "none"
  | "candidate"
  | "registered"
  | "needsVerification"
  | "translate"
  | "outdated"
  | "checking";

/** 목록 종류와 후보 조회 결과(새로 만들기만 조회) > 비짓서울 상태 */
export function toTodoStatus(
  kind: TodoListKind,
  item: TodoItem,
  relatedContentView: RelatedContentView | null,
): TodoStatus {
  if (kind === "translate") {
    return "translate";
  }
  if (kind === "outdated") {
    return "outdated";
  }
  if (item.isRegistered) {
    return "registered";
  }
  if (relatedContentView === null) {
    return "none";
  }
  switch (relatedContentView.phase) {
    case "loading":
      return "checking";
    case "ready":
      return "candidate";
    case "empty":
    case "hidden":
      return "none";
  }
}

export const todoStatusLabel: Record<TodoStatus, string> = {
  none: "미등록",
  candidate: "후보 있음",
  registered: "등록됨",
  needsVerification: "장소 확인 필요",
  translate: "번역 필요",
  outdated: "정보 오래됨",
  checking: "확인 중",
};
