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
  readTodoListKind,
  toOperatorViewSearch,
  toTodoListSearch,
  type OperatorView,
} from "./operatorNavigation";
import type { TodoFocus } from "./todo/TodoContent";
import type { TodoListKind } from "./todo/todoFilter";
import { TodoView } from "./todo/TodoView";
import { ToolsView } from "./tools/ToolsView";
import { TrendView } from "./trend/TrendView";

/**
 * 운영자 화면 틀: 왼쪽 사이드바 + 고른 화면 (첫 화면은 한눈에 보기)
 * 할 일 목록은 여기서 한 번만 불러와 내려 줌 (메뉴를 바꿨다 돌아와도 다시 부르지 않음)
 * AI 브리핑·뜨는 지역은 할 일과 동시에 불러옴 (브리핑은 서버 저장본을 바로 받음)
 */
export function OperatorShell() {
  // 브라우저에서만 그려지므로 시작 때 주소를 읽어도 됨
  const [currentView, setCurrentView] = useState<OperatorView>(() =>
    readOperatorView(window.location.search),
  );
  // 비짓서울 콘텐츠에서 보는 목록 (메뉴와 화면 안 탭이 함께 씀)
  const [todoKind, setTodoKind] = useState<TodoListKind>(() => readTodoListKind(window.location.search));
  // 메뉴나 한눈에 보기에서 들어올 때마다 올려 목록 화면을 처음 상태로 엶 (처리 내역·서랍 닫힘)
  const [todoEntryCount, setTodoEntryCount] = useState(0);
  // 한눈에 보기에서 눌러 온 항목: 할 일 화면의 그 항목, 지역 분석 화면의 그 지역 (메뉴로 옮기면 비움)
  const [todoFocus, setTodoFocus] = useState<TodoFocus | null>(null);
  const [focusedAreaName, setFocusedAreaName] = useState<string | null>(null);
  // 쇼츠 분석·관리 설정이 주간 값을 씀 (주 이동은 여기서 주소와 함께 처리)
  const weeklyReport = useWeeklyReportState(isWeeklyReportView(currentView));
  // 데이터 서버 값이라 이 탭에도 따로 보관하지 않음 (snapshotKey 없음)
  const todosResource = useRemoteResource(fetchOperatorTodos);
  const { data: todos } = todosResource;
  // 뜨는 지역은 할 일과 동시에 부름 (데이터 서버 호출은 백엔드 전용 실행기가 3개로 제한함)
  const areasResource = useRemoteResource(fetchOperatorAreas);
  // 브리핑은 저장본을 바로 받으므로 처음부터 부름 (실패해도 화면에 영향이 없음, 값이 올 때만 그림)
  const briefingResource = useRemoteResource(fetchOperatorBriefing);
  const risingAreaCount =
    areasResource.data === null || !areasResource.data.isAvailable
      ? null
      : areasResource.data.areas.filter((area) => area.isRising).length;

  const replaceAddressSearch = (search: string) =>
    window.history.replaceState(null, "", `${window.location.pathname}${search}`);

  const moveToView = (view: OperatorView) => {
    setCurrentView(view);
    // 주소에도 반영 (새로고침해도 같은 화면, 쇼츠 분석은 보던 주도 함께)
    replaceAddressSearch(toOperatorViewSearch(view, weeklyReport.requestedWeekStart));
  };

  // 화면 안 탭: 거르기 조건은 유지하고 목록만 바꿈
  const changeTodoKind = (kind: TodoListKind) => {
    setTodoKind(kind);
    replaceAddressSearch(toTodoListSearch(kind));
  };

  const openTodoList = (kind: TodoListKind, focus: TodoFocus | null) => {
    setTodoFocus(focus);
    setFocusedAreaName(null);
    setTodoEntryCount((entryCount) => entryCount + 1);
    setCurrentView("todo");
    changeTodoKind(kind);
  };

  const selectView = (view: OperatorView) => {
    if (view === "todo") {
      openTodoList("newContent", null);
      return;
    }
    setTodoFocus(null);
    setFocusedAreaName(null);
    moveToView(view);
  };

  const openTodo = (kind: TodoListKind, placeKey: string) => openTodoList(kind, { kind, placeKey });

  const openArea = (areaName: string) => {
    setTodoFocus(null);
    setFocusedAreaName(areaName);
    moveToView("areas");
  };

  const shiftWeek = (weekOffset: number) => {
    const shiftedWeekStart = weeklyReport.shiftWeek(weekOffset);
    if (shiftedWeekStart !== null) {
      replaceAddressSearch(toOperatorViewSearch(currentView, shiftedWeekStart));
    }
  };

  return (
    <div className="flex min-h-dvh flex-col md:block">
      <OperatorSidebar
        currentView={currentView}
        currentTodoKind={todoKind}
        todos={todos}
        risingAreaCount={risingAreaCount}
        onViewSelected={selectView}
        onTodoListSelected={(kind) => openTodoList(kind, null)}
      />
      <div className="min-w-0 flex-1 md:ml-56">
        {currentView === "trend" && (
          <TrendView
            todosResource={todosResource}
            areasResource={areasResource}
            briefing={briefingResource.data}
            isBriefingLoading={briefingResource.data === null && briefingResource.error === null}
            onViewSelected={selectView}
            onTodoSelected={openTodo}
            onAreaSelected={openArea}
          />
        )}
        {currentView === "todo" && (
          <TodoView
            key={todoEntryCount}
            todosResource={todosResource}
            requestedKind={todoKind}
            onKindSelected={changeTodoKind}
            initialFocus={todoFocus}
          />
        )}
        {currentView === "areas" && (
          <AreasView
            areasResource={areasResource}
            todos={todos}
            initialSelectedName={focusedAreaName}
            onTodosReloadRequested={todosResource.reload}
          />
        )}
        {currentView === "tools" && (
          <ToolsView reportResource={weeklyReport.reportResource} />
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
