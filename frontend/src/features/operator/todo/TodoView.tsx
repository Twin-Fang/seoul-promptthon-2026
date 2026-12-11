"use client";

import { useState } from "react";
import type { OperatorTodos, TodoItem } from "@/api/seoulitOperatorApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Skeleton } from "@/design/components/Skeleton";
import { joinClassNames } from "@/design/joinClassNames";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { TodoDetailPanel } from "./TodoDetailPanel";
import { TodoListPanel } from "./TodoListPanel";
import { TodoSummaryTabs } from "./TodoSummaryTabs";
import type { TodoListKind } from "./todoFilter";
import { todoListKinds } from "./todoLabels";

// 비짓서울과 비교하는 기능을 못 쓸 때 보여 주는 목록 (실재 확인만으로 고른 목록)
const KINDS_WITHOUT_VISIT_SEOUL_CHECK: readonly TodoListKind[] = ["verify"];

interface TodoViewProps {
  todosResource: RemoteResource<OperatorTodos>;
}

/** 할 일 화면의 불러오는 중 표시: 최대 1분쯤 걸릴 수 있다는 안내와 뼈대 */
function TodoLoading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <p className="text-base text-text">
        할 일을 불러오는 중입니다. 영상에 나온 장소를 비짓서울과 비교하느라 최대
        1분쯤 걸릴 수 있습니다.
      </p>
      <div aria-hidden className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {todoListKinds.map((kind) => (
          <Skeleton key={kind} className="h-24 w-full" />
        ))}
      </div>
      <div aria-hidden className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, rowIndex) => (
          <Skeleton key={rowIndex} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

interface TodoContentProps {
  todos: OperatorTodos;
  onReloadRequested: () => void;
}

/** 할 일 본문: 건수 요약 > 고른 목록(거르기·표) + 오른쪽 상세 패널 */
function TodoContent({ todos, onReloadRequested }: TodoContentProps) {
  const visibleKinds = todos.isVisitSeoulCheckAvailable
    ? todoListKinds
    : KINDS_WITHOUT_VISIT_SEOUL_CHECK;
  const [requestedKind, setRequestedKind] =
    useState<TodoListKind>("newContent");
  const [selectedPlaceKey, setSelectedPlaceKey] = useState<string | null>(null);
  const selectedKind = visibleKinds.includes(requestedKind)
    ? requestedKind
    : visibleKinds[0];
  // 다시 불러와 목록이 바뀌어도 같은 장소를 찾아 보여 줌
  const selectedItem: TodoItem | null =
    todos[selectedKind].find((item) => item.placeKey === selectedPlaceKey) ??
    null;

  const hasNothingToDo =
    visibleKinds.every((kind) => todos[kind].length === 0) &&
    todos.uncheckedPlaceCount === 0;
  if (hasNothingToDo) {
    return (
      <EmptyState
        title="지금 할 일이 없습니다"
        description={`${todos.periodStart} ~ ${todos.periodEnd} 영상에 나온 장소 중 새로 만들거나 고칠 곳이 없습니다.`}
      />
    );
  }

  const selectKind = (kind: TodoListKind) => {
    setRequestedKind(kind);
    setSelectedPlaceKey(null);
  };

  return (
    <div className="flex items-start gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {!todos.isVisitSeoulCheckAvailable && (
          <InlineStatus tone="warning">
            비짓서울과 비교하는 기능을 지금 쓸 수 없어 “확인 필요” 목록만 보여
            드립니다.
          </InlineStatus>
        )}
        {todos.uncheckedPlaceCount > 0 && (
          <InlineStatus
            tone="info"
            action={
              <Button
                variant="outline"
                size="small"
                onClick={onReloadRequested}
              >
                다시 불러오기
              </Button>
            }
          >
            {todos.uncheckedPlaceCount}곳은 확인하지 못했습니다.
          </InlineStatus>
        )}
        <TodoSummaryTabs
          kinds={visibleKinds}
          countByKind={{
            newContent: todos.newContent.length,
            verify: todos.verify.length,
            translate: todos.translate.length,
            outdated: todos.outdated.length,
          }}
          selectedKind={selectedKind}
          onKindSelected={selectKind}
        />
        <TodoListPanel
          key={selectedKind}
          kind={selectedKind}
          items={todos[selectedKind]}
          selectedPlaceKey={selectedItem?.placeKey ?? null}
          isDetailOpen={selectedItem !== null}
          onItemSelected={(item) => setSelectedPlaceKey(item.placeKey)}
        />
      </div>
      {selectedItem !== null && (
        <TodoDetailPanel
          key={selectedItem.placeKey}
          kind={selectedKind}
          item={selectedItem}
          onCloseRequested={() => setSelectedPlaceKey(null)}
        />
      )}
    </div>
  );
}

/** 할 일 화면: 제목 + 불러오는 중·실패·본문 (다시 불러오는 동안·실패해도 마지막 값 유지) */
export function TodoView({ todosResource }: TodoViewProps) {
  const { data, error, isFetching, reload } = todosResource;

  return (
    <div className="flex flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <h1 className="font-display text-title text-text">할 일</h1>
        {data !== null && (
          <p className="mt-1 text-sm text-text-muted">
            <span className="tabular-nums">
              {data.periodStart} ~ {data.periodEnd}
            </span>{" "}
            · 분석한 쇼츠 {data.totalVideoCount}개
          </p>
        )}
      </header>
      {data === null && error === null && <TodoLoading />}
      {error !== null && (
        <ErrorState
          title={
            data === null
              ? "할 일을 불러오지 못했습니다"
              : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"
          }
          message={toDashboardErrorText(error)}
          retryLabel="다시 시도"
          onRetryRequested={reload}
        />
      )}
      {data !== null && (
        <div
          className={joinClassNames(
            "transition-opacity duration-(--seoulit-duration-base)",
            isFetching && "opacity-60",
          )}
        >
          <TodoContent todos={data} onReloadRequested={reload} />
        </div>
      )}
    </div>
  );
}
