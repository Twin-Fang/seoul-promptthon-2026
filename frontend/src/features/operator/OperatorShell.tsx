"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchOperatorAreas,
  fetchOperatorBriefing,
  fetchOperatorTodos,
  fetchOperatorUpdates,
} from "@/api/seoulitOperatorApiClient";
import type { OperatorAreas, OperatorUpdates } from "@/api/seoulitOperatorApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { useWeeklyReportState } from "@/features/dashboard/useWeeklyReportState";
import { AnalysisView } from "./analysis/AnalysisView";
import { AreasView } from "./areas/AreasView";
import { FestivalsView } from "./festivals/FestivalsView";
import { OperationsView } from "./operations/OperationsView";
import { OperatorOverview } from "./OperatorOverview";
import { OperatorPageHeader } from "./OperatorPageHeader";
import { OperatorSidebar } from "./OperatorSidebar";
import { SettingsView } from "./settings/SettingsView";
import {
  isWeeklyReportView,
  readOperatorView,
  resolveOperatorView,
  toOperatorViewSearch,
  type ViewAvailability,
  type OperatorView,
} from "./operatorNavigation";
import { NewsView } from "./news/NewsView";
import { TodoView } from "./todo/TodoView";
import { TrendView } from "./trend/TrendView";

/** 불러오기 상태 > 쓸 수 있는지: 값이 있으면 그 값, 값 없이 실패했으면 쓸 수 없음, 아니면 아직 모름 */
function toAvailability(
  resource: RemoteResource<OperatorUpdates | OperatorAreas>,
): ViewAvailability {
  if (resource.data !== null) {
    return resource.data.isAvailable ? "available" : "unavailable";
  }
  return resource.error === null ? "pending" : "unavailable";
}

/** 그리는 화면 > 사이드바에서 눌린 메뉴 (기다림 화면은 요청한 메뉴) */
function toSidebarView(
  currentView: ReturnType<typeof resolveOperatorView>,
  requestedView: OperatorView,
): OperatorView {
  return currentView === "newsLoading" || currentView === "areasLoading"
    ? requestedView
    : currentView;
}

/**
 * 운영자 화면 틀: 왼쪽 사이드바 + 고른 화면
 * 할 일 목록은 여기서 한 번만 불러와 내려 줌 (메뉴를 바꿨다 돌아와도 다시 부르지 않음)
 * 비짓서울 새 소식, 뜨는 지역은 할 일을 다 불러온 뒤(성공이든 실패든) 뒤에서 불러오고, 받아온 뒤에만 메뉴에 나타남
 * 축제·행사 메뉴는 뜨는 지역과 함께 나타남 (지역 좌표를 쓰므로)
 */
export function OperatorShell() {
  // 브라우저에서만 그려지므로 시작 때 주소를 읽어도 됨
  // 요청한 화면을 그대로 두고, 열려 있는지는 그릴 때 따짐 (새 소식은 늦게 열림)
  const [requestedView, setRequestedView] = useState<OperatorView>(() =>
    readOperatorView(window.location.search),
  );
  const [updatePage, setUpdatePage] = useState(1);
  // 주간 값을 쓰는 화면(콘텐츠 분석, 운영·비용, 설정·연동)이 같은 주를 공유
  const weeklyReport = useWeeklyReportState(isWeeklyReportView(requestedView));
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  const hasTodosFinished = todos !== null || todosResource.error !== null;
  const fetchUpdates = useMemo(
    () => (hasTodosFinished ? () => fetchOperatorUpdates(updatePage) : null),
    [hasTodosFinished, updatePage],
  );
  const updatesResource = useRemoteResource(fetchUpdates);
  const fetchAreas = useMemo(
    () => (hasTodosFinished ? fetchOperatorAreas : null),
    [hasTodosFinished],
  );
  const areasResource = useRemoteResource(fetchAreas);
  // 브리핑은 서버가 아직 없거나 실패해도 화면에 영향이 없음 (값이 올 때만 그림)
  const fetchBriefing = useMemo(
    () => (hasTodosFinished ? fetchOperatorBriefing : null),
    [hasTodosFinished],
  );
  const briefingResource = useRemoteResource(fetchBriefing);
  const newsAvailability = toAvailability(updatesResource);
  const areasAvailability = toAvailability(areasResource);
  const isNewsAvailable = newsAvailability === "available";
  const isAreasAvailable = areasAvailability === "available";
  const risingAreaCount =
    areasResource.data === null
      ? null
      : areasResource.data.areas.filter((area) => area.isRising).length;
  const currentView = resolveOperatorView(
    requestedView,
    newsAvailability,
    areasAvailability,
  );
  const todoCount =
    todos === null
      ? null
      : todos.newContent.length +
        todos.verify.length +
        todos.translate.length +
        todos.outdated.length;

  const selectView = (view: OperatorView) => {
    setRequestedView(view);
    // 주소에도 반영 (새로고침해도 같은 화면, 주간 화면은 보던 주도 함께)
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${toOperatorViewSearch(view, weeklyReport.requestedWeekStart)}`,
    );
  };

  const shiftWeek = (weekOffset: number) => {
    const shiftedWeekStart = weeklyReport.shiftWeek(weekOffset);
    if (shiftedWeekStart !== null) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${toOperatorViewSearch(requestedView, shiftedWeekStart)}`,
      );
    }
  };

  // 새 소식·뜨는 지역·축제 링크로 들어왔는데 쓸 수 없다고 하면 화면은 할 일로 바뀌므로 주소도 맞춤
  useEffect(() => {
    const isNewsUnavailable =
      requestedView === "news" && newsAvailability === "unavailable";
    const isAreasUnavailable =
      (requestedView === "areas" || requestedView === "festivals") &&
      areasAvailability === "unavailable";
    if (isNewsUnavailable || isAreasUnavailable) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${toOperatorViewSearch("todo")}`,
      );
    }
  }, [requestedView, newsAvailability, areasAvailability]);

  return (
    <div className="flex min-h-dvh flex-col md:block">
      <OperatorSidebar
        currentView={toSidebarView(currentView, requestedView)}
        todoCount={todoCount}
        newsCount={updatesResource.data?.totalCount ?? null}
        isNewsAvailable={isNewsAvailable}
        isAreasAvailable={isAreasAvailable}
        risingAreaCount={risingAreaCount}
        onViewSelected={selectView}
      />
      <div className="min-w-0 flex-1 md:ml-56">
        {currentView === "analysis" && (
          <AnalysisView
            reportResource={weeklyReport.reportResource}
            weekLabel={weeklyReport.weekLabel}
            onWeekShiftRequested={shiftWeek}
          />
        )}
        {currentView === "operations" && (
          <OperationsView
            reportResource={weeklyReport.reportResource}
            weekLabel={weeklyReport.weekLabel}
            onWeekShiftRequested={shiftWeek}
          />
        )}
        {currentView === "settings" && (
          <SettingsView
            reportResource={weeklyReport.reportResource}
            weekLabel={weeklyReport.weekLabel}
          />
        )}
        {(currentView === "news" || currentView === "newsLoading") && (
          <NewsView
            updatesResource={updatesResource}
            onPageChanged={setUpdatePage}
          />
        )}
        {currentView === "areasLoading" && (
          <>
            <OperatorPageHeader title="뜨는 지역" />
            <div role="status" className="px-4 pt-5.5 sm:px-7">
              <p className="text-base text-text">
                지역을 불러오는 중입니다. 할 일을 먼저 불러온 뒤 이어서 불러오느라 시간이 걸릴 수 있습니다.
              </p>
            </div>
          </>
        )}
        {currentView === "areas" && (
          <AreasView areasResource={areasResource} todos={todos} />
        )}
        {currentView === "festivals" && <FestivalsView />}
        {currentView === "trend" && (
          <TrendView
            todosResource={todosResource}
            areas={areasResource.data}
            updates={updatesResource.data}
            briefing={briefingResource.data}
          />
        )}
        {currentView === "todo" && (
          <TodoView
            todosResource={todosResource}
            overview={
              <OperatorOverview
                areas={areasResource.data}
                updates={updatesResource.data}
                onViewSelected={selectView}
              />
            }
          />
        )}
      </div>
    </div>
  );
}
