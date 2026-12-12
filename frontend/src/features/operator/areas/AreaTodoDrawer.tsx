"use client";

import { toRelatedContentView } from "../todo/relatedContentQueue";
import { TodoDrawer } from "../todo/TodoDrawer";
import { toTodoStatus } from "../todo/todoStatus";
import { useRelatedContent } from "../todo/useRelatedContent";
import type { AreaTodoEntry } from "./areaDisplay";

interface AreaTodoDrawerProps {
  // 고른 장소의 할 일 (null 이면 닫힘)
  entry: AreaTodoEntry | null;
  onResolved: () => void;
  onCloseRequested: () => void;
}

/** 지역 분석에서 누른 장소의 상세: 할 일 화면과 같은 서랍을 그 자리에서 엶 (후보 조회는 새로 만들기만) */
export function AreaTodoDrawer({ entry, onResolved, onCloseRequested }: AreaTodoDrawerProps) {
  const relatedContentName = entry?.kind === "newContent" ? entry.item.displayName : null;
  const relatedContentEntries = useRelatedContent(relatedContentName === null ? [] : [relatedContentName]);
  const relatedContentView =
    relatedContentName === null ? null : toRelatedContentView(relatedContentEntries[relatedContentName]);
  return (
    <TodoDrawer
      item={entry?.item ?? null}
      status={entry === null ? "none" : toTodoStatus(entry.kind, entry.item, relatedContentView)}
      relatedContentView={relatedContentView}
      kind={entry?.kind ?? "newContent"}
      onResolved={onResolved}
      onCloseRequested={onCloseRequested}
    />
  );
}
