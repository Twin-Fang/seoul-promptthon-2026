"use client";

import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { ErrorState } from "@/design/components/ErrorState";
import { Skeleton } from "@/design/components/Skeleton";
import { joinClassNames } from "@/design/joinClassNames";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { VISIT_SEOUL_CONTENT_TITLE } from "../operatorNavigation";
import { TodoContent, type TodoFocus } from "./TodoContent";
import type { TodoListKind } from "./todoFilter";
import { todoListKinds } from "./todoLabels";

interface TodoViewProps {
  todosResource: RemoteResource<OperatorTodos>;
  requestedKind: TodoListKind;
  onKindSelected: (kind: TodoListKind) => void;
  // 한눈에 보기에서 눌러 온 항목 (바로 열어 보임)
  initialFocus: TodoFocus | null;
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

/** 할 일 화면: 값이 오면 본문(머리 포함), 그 전에는 머리 + 불러오는 중·실패 (다시 불러오는 동안·실패해도 마지막 값 유지) */
export function TodoView({ todosResource, requestedKind, onKindSelected, initialFocus }: TodoViewProps) {
  const { data, error, isFetching, reload } = todosResource;

  return (
    <>
      {data === null && <OperatorPageHeader title={VISIT_SEOUL_CONTENT_TITLE} />}
      {error !== null && (
        <div className="px-4 pt-5.5 sm:px-7">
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
        </div>
      )}
      {data === null && error === null && (
        <div className="px-4 pt-5.5 sm:px-7">
          <TodoLoading />
        </div>
      )}
      {data !== null && (
        <div
          className={joinClassNames(
            "transition-opacity duration-(--seoulit-duration-base)",
            isFetching && "opacity-60",
          )}
        >
          <TodoContent
            todos={data}
            requestedKind={requestedKind}
            onKindSelected={onKindSelected}
            initialFocus={initialFocus}
            onReloadRequested={reload}
          />
        </div>
      )}
    </>
  );
}
