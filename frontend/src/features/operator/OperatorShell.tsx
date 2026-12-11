"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchOperatorTodos,
  fetchOperatorUpdates,
} from "@/api/seoulitOperatorApiClient";
import type { OperatorUpdates } from "@/api/seoulitOperatorApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { DashboardContent } from "@/features/dashboard/DashboardContent";
import { OperatorPageHeader } from "./OperatorPageHeader";
import { OperatorSidebar } from "./OperatorSidebar";
import {
  readOperatorView,
  resolveOperatorView,
  toOperatorViewSearch,
  type NewsAvailability,
  type OperatorView,
} from "./operatorNavigation";
import { NewsView } from "./news/NewsView";
import { TodoView } from "./todo/TodoView";

/** 새 소식 불러오기 상태 > 쓸 수 있는지: 값이 있으면 그 값, 값 없이 실패했으면 쓸 수 없음, 아니면 아직 모름 */
function toNewsAvailability(
  updatesResource: RemoteResource<OperatorUpdates>,
): NewsAvailability {
  if (updatesResource.data !== null) {
    return updatesResource.data.isAvailable ? "available" : "unavailable";
  }
  return updatesResource.error === null ? "pending" : "unavailable";
}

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
  // 사이드바에서 고른 기존 구역 (고를 때마다 번호가 늘어 같은 구역을 다시 골라도 이동)
  const [legacySectionRequest, setLegacySectionRequest] = useState<{
    sectionId: string;
    requestNumber: number;
  } | null>(null);
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  const hasTodosFinished = todos !== null || todosResource.error !== null;
  const fetchUpdates = useMemo(
    () => (hasTodosFinished ? () => fetchOperatorUpdates(updatePage) : null),
    [hasTodosFinished, updatePage],
  );
  const updatesResource = useRemoteResource(fetchUpdates);
  const newsAvailability = toNewsAvailability(updatesResource);
  const isNewsAvailable = newsAvailability === "available";
  const currentView = resolveOperatorView(requestedView, newsAvailability);
  const todoCount =
    todos === null
      ? null
      : todos.newContent.length +
        todos.verify.length +
        todos.translate.length +
        todos.outdated.length;

  const selectView = (view: OperatorView) => {
    setRequestedView(view);
    setLegacySectionRequest(null);
    // 주소에도 반영 (새로고침해도 같은 화면)
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${toOperatorViewSearch(view)}`,
    );
  };

  const selectLegacySection = (sectionId: string) => {
    selectView("legacy");
    setLegacySectionRequest((previousRequest) => ({
      sectionId,
      requestNumber: (previousRequest?.requestNumber ?? 0) + 1,
    }));
  };

  // 기존 구역을 고르면 화면이 그려진 뒤 그 구역으로 이동 (구역 id 는 기존 구역 화면의 카드)
  useEffect(() => {
    if (currentView !== "legacy" || legacySectionRequest === null) {
      return;
    }
    const frameId = window.requestAnimationFrame(() =>
      document
        .getElementById(legacySectionRequest.sectionId)
        ?.scrollIntoView({ block: "start" }),
    );
    return () => window.cancelAnimationFrame(frameId);
  }, [currentView, legacySectionRequest]);

  // 새 소식 링크로 들어왔는데 쓸 수 없다고 하면 화면은 할 일로 바뀌므로 주소도 맞춤
  useEffect(() => {
    if (requestedView === "news" && newsAvailability === "unavailable") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${toOperatorViewSearch("todo")}`,
      );
    }
  }, [requestedView, newsAvailability]);

  return (
    <div className="flex min-h-dvh flex-col md:block">
      <OperatorSidebar
        currentView={currentView === "newsLoading" ? "news" : currentView}
        currentLegacySectionId={legacySectionRequest?.sectionId ?? null}
        todoCount={todoCount}
        newsCount={updatesResource.data?.totalCount ?? null}
        isNewsAvailable={isNewsAvailable}
        onViewSelected={selectView}
        onLegacySectionSelected={selectLegacySection}
      />
      <div className="min-w-0 flex-1 md:ml-56">
        {currentView === "legacy" && (
          <>
            <OperatorPageHeader
              title="기존 구역"
              subtitle="주간 리포트 · 인기 장소 · 처리 비용 · 평가 · 엔진 상태"
            />
            <DashboardContent />
          </>
        )}
        {(currentView === "news" || currentView === "newsLoading") && (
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
