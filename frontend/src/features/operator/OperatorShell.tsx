"use client";

import { useMemo, useState } from "react";
import {
  fetchOperatorTodos,
  fetchOperatorUpdates,
} from "@/api/seoulitOperatorApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { DashboardContent } from "@/features/dashboard/DashboardContent";
import { OperatorSidebar } from "./OperatorSidebar";
import {
  readOperatorView,
  toAvailableOperatorView,
  toOperatorViewSearch,
  type OperatorView,
} from "./operatorNavigation";
import { NewsView } from "./news/NewsView";
import { TodoView } from "./todo/TodoView";

/**
 * 운영자 화면 틀: 왼쪽 사이드바 + 고른 화면
 * 할 일 목록은 여기서 한 번만 불러와 내려 줌 (메뉴를 바꿨다 돌아와도 다시 부르지 않음)
 * 비짓서울 새 소식은 할 일을 다 불러온 뒤(성공이든 실패든) 뒤에서 불러오고, 받아온 뒤에만 메뉴에 나타남
 */
export function OperatorShell() {
  // 브라우저에서만 그려지므로 시작 때 주소를 읽어도 됨
  // 요청한 화면을 그대로 두고, 열려 있는지는 그릴 때 따짐 (새 소식은 늦게 열림)
  const [requestedView, setRequestedView] = useState<OperatorView>(() =>
    readOperatorView(window.location.search),
  );
  const [updatePage, setUpdatePage] = useState(1);
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  const hasTodosFinished = todos !== null || todosResource.error !== null;
  const fetchUpdates = useMemo(
    () => (hasTodosFinished ? () => fetchOperatorUpdates(updatePage) : null),
    [hasTodosFinished, updatePage],
  );
  const updatesResource = useRemoteResource(fetchUpdates);
  const isNewsAvailable = updatesResource.data?.isAvailable === true;
  const currentView = toAvailableOperatorView(requestedView, isNewsAvailable);
  const todoCount =
    todos === null
      ? null
      : todos.newContent.length +
        todos.verify.length +
        todos.translate.length +
        todos.outdated.length;

  const selectView = (view: OperatorView) => {
    setRequestedView(view);
    // 주소에도 반영 (새로고침해도 같은 화면)
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${toOperatorViewSearch(view)}`,
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-dashboard flex-col md:flex-row">
      <OperatorSidebar
        currentView={currentView}
        todoCount={todoCount}
        isNewsAvailable={isNewsAvailable}
        onViewSelected={selectView}
      />
      <div className="min-w-0 flex-1">
        {currentView === "legacy" && <DashboardContent />}
        {currentView === "news" && (
          <NewsView
            updatesResource={updatesResource}
            onPageChanged={setUpdatePage}
          />
        )}
        {currentView === "todo" && <TodoView todosResource={todosResource} />}
      </div>
    </div>
  );
}
