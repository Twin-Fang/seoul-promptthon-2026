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
import type { TodoFocus } from "./todo/TodoContent";
import type { TodoListKind } from "./todo/todoFilter";
import { TodoView } from "./todo/TodoView";
import { ToolsView } from "./tools/ToolsView";
import { countTodos } from "./trend/trendSummary";
import { TrendView } from "./trend/TrendView";

/**
 * 운영자 화면 틀: 왼쪽 사이드바 + 고른 화면 (첫 화면은 한눈에 보기)
 * 할 일 목록은 여기서 한 번만 불러와 내려 줌 (메뉴를 바꿨다 돌아와도 다시 부르지 않음)
 * AI 브리핑은 할 일을 다 불러온 뒤(성공이든 실패든) 뒤에서 불러옴, 뜨는 지역은 할 일과 동시에 불러옴
 */
export function OperatorShell() {
  // 브라우저에서만 그려지므로 시작 때 주소를 읽어도 됨
  const [currentView, setCurrentView] = useState<OperatorView>(() =>
    readOperatorView(window.location.search),
  );
  // 한눈에 보기에서 눌러 온 항목: 할 일 화면의 그 항목, 뜨는 지역 화면의 그 지역 (메뉴로 옮기면 비움)
  const [todoFocus, setTodoFocus] = useState<TodoFocus | null>(null);
  const [focusedAreaName, setFocusedAreaName] = useState<string | null>(null);
  // 콘텐츠 분석·수집·연동이 주간 값을 씀 (주 이동은 여기서 주소와 함께 처리)
  const weeklyReport = useWeeklyReportState(isWeeklyReportView(currentView));
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  const hasTodosFinished = todos !== null || todosResource.error !== null;
  // 뜨는 지역은 할 일과 동시에 부름 (데이터 서버 호출은 백엔드 전용 실행기가 3개로 제한함)
  const areasResource = useRemoteResource(fetchOperatorAreas);
  // 브리핑은 서버가 아직 없거나 실패해도 화면에 영향이 없음 (값이 올 때만 그림)
  const briefingResource = useRemoteResource(
    hasTodosFinished ? fetchOperatorBriefing : null,
  );
  const risingAreaCount =
    areasResource.data === null || !areasResource.data.isAvailable
      ? null
      : areasResource.data.areas.filter((area) => area.isRising).length;
  const todoCount = todos === null ? null : countTodos(todos);

  const moveToView = (view: OperatorView) => {
    setCurrentView(view);
    // 주소에도 반영 (새로고침해도 같은 화면, 콘텐츠 분석은 보던 주도 함께)
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${toOperatorViewSearch(view, weeklyReport.requestedWeekStart)}`,
    );
  };

  const selectView = (view: OperatorView) => {
    setTodoFocus(null);
    setFocusedAreaName(null);
    moveToView(view);
  };

  const openTodo = (kind: TodoListKind, placeKey: string) => {
    setTodoFocus({ kind, placeKey });
    setFocusedAreaName(null);
    moveToView("todo");
  };

  const openArea = (areaName: string) => {
    setTodoFocus(null);
    setFocusedAreaName(areaName);
    moveToView("areas");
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
            onTodoSelected={openTodo}
            onAreaSelected={openArea}
          />
        )}
        {currentView === "todo" && (
          <TodoView todosResource={todosResource} initialFocus={todoFocus} />
        )}
        {currentView === "areas" && (
          <AreasView
            areasResource={areasResource}
            todos={todos}
            initialSelectedName={focusedAreaName}
          />
        )}
        {currentView === "tools" && (
          <ToolsView
            reportResource={weeklyReport.reportResource}
            weekLabel={weeklyReport.weekLabel}
            onWeekShiftRequested={shiftWeek}
          />
        )}
        {currentView === "analysis" && (
          <AnalysisView
            reportResource={weeklyReport.reportResource}
            todos={todos}
            weekLabel={weeklyReport.weekLabel}
            onWeekShiftRequested={shiftWeek}
          />
        )}
      </div>
    </div>
  );
}
