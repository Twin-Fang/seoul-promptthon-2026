"use client";

import { useState } from "react";
import {
  fetchOperatorAreas,
  fetchOperatorBriefing,
  fetchOperatorTodos,
} from "@/api/seoulitOperatorApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { useWeeklyReportState } from "@/features/dashboard/useWeeklyReportState";
import { AnalysisView } from "./analysis/AnalysisView";
import { AreasView } from "./areas/AreasView";
import { OperatorSidebar } from "./OperatorSidebar";
import {
  isWeeklyReportView,
  readOperatorView,
  toOperatorViewSearch,
  type OperatorView,
} from "./operatorNavigation";
import { TodoView } from "./todo/TodoView";
import { TrendView } from "./trend/TrendView";

/**
 * 운영자 화면 틀: 왼쪽 사이드바 + 고른 화면 (첫 화면은 동향)
 * 할 일 목록은 여기서 한 번만 불러와 내려 줌 (메뉴를 바꿨다 돌아와도 다시 부르지 않음)
 * 뜨는 지역·AI 브리핑은 할 일을 다 불러온 뒤(성공이든 실패든) 뒤에서 불러옴 (데이터 서버를 한꺼번에 두드리지 않음)
 */
export function OperatorShell() {
  // 브라우저에서만 그려지므로 시작 때 주소를 읽어도 됨
  const [currentView, setCurrentView] = useState<OperatorView>(() =>
    readOperatorView(window.location.search),
  );
  // 콘텐츠 분석이 주간 값을 씀 (주 이동은 여기서 주소와 함께 처리)
  const weeklyReport = useWeeklyReportState(isWeeklyReportView(currentView));
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  const hasTodosFinished = todos !== null || todosResource.error !== null;
  const areasResource = useRemoteResource(
    hasTodosFinished ? fetchOperatorAreas : null,
  );
  // 브리핑은 서버가 아직 없거나 실패해도 화면에 영향이 없음 (값이 올 때만 그림)
  const briefingResource = useRemoteResource(
    hasTodosFinished ? fetchOperatorBriefing : null,
  );
  const risingAreaCount =
    areasResource.data === null || !areasResource.data.isAvailable
      ? null
      : areasResource.data.areas.filter((area) => area.isRising).length;
  const todoCount =
    todos === null
      ? null
      : todos.newContent.length +
        todos.verify.length +
        todos.translate.length +
        todos.outdated.length;

  const selectView = (view: OperatorView) => {
    setCurrentView(view);
    // 주소에도 반영 (새로고침해도 같은 화면, 콘텐츠 분석은 보던 주도 함께)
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
        `${window.location.pathname}${toOperatorViewSearch(currentView, shiftedWeekStart)}`,
      );
    }
  };

  return (
    <div className="flex min-h-dvh flex-col md:block">
      <OperatorSidebar
        currentView={currentView}
        todoCount={todoCount}
        risingAreaCount={risingAreaCount}
        onViewSelected={selectView}
      />
      <div className="min-w-0 flex-1 md:ml-56">
        {currentView === "trend" && (
          <TrendView
            todosResource={todosResource}
            areasResource={areasResource}
            briefing={briefingResource.data}
            onViewSelected={selectView}
          />
        )}
        {currentView === "todo" && <TodoView todosResource={todosResource} />}
        {currentView === "areas" && (
          <AreasView areasResource={areasResource} todos={todos} />
        )}
        {currentView === "analysis" && (
          <AnalysisView
            reportResource={weeklyReport.reportResource}
            weekLabel={weeklyReport.weekLabel}
            onWeekShiftRequested={shiftWeek}
          />
        )}
      </div>
    </div>
  );
}
