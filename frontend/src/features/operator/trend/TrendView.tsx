"use client";

import type {
  OperatorAreas,
  OperatorBriefing,
  OperatorTodos,
} from "@/api/seoulitOperatorApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import type { RemoteResource } from "@/core/useRemoteResource";
import { ErrorState } from "@/design/components/ErrorState";
import { Skeleton } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { ChartPanel } from "../ChartPanel";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { toDottedDate } from "../todo/todoFormatters";
import type { TodoListKind } from "../todo/todoFilter";
import type { OperatorView } from "../operatorNavigation";
import { BriefingCard } from "./BriefingCard";
import { BriefingLoadingCard } from "./BriefingLoadingCard";
import { KeyNumbers } from "./KeyNumbers";
import { PriorityTodoList } from "./PriorityTodoList";
import { TrendingAreaList } from "./TrendingAreaList";
import { WeeklyVideoChart } from "./TrendCharts";
import { toMostFeaturedAreas, toPriorityTodos, toTrendKeyNumbers, toTrendingAreaCardStatus, toTrendingAreas } from "./trendSummary";

interface TrendViewProps {
  todosResource: RemoteResource<OperatorTodos>;
  // 뜨는 지역은 뒤에서 불러오므로 아직 못 불러왔으면 data 가 null (그 구역은 불러오는 중으로 그림)
  areasResource: RemoteResource<OperatorAreas>;
  briefing: OperatorBriefing | null;
  // 저장본이 없어 처음 만드는 중이면 브리핑 칸만 로딩으로 둠
  isBriefingLoading: boolean;
  onViewSelected: (view: OperatorView) => void;
  onTodoSelected: (kind: TodoListKind, placeKey: string) => void;
  onAreaSelected: (areaName: string) => void;
}

/** 한눈에 보기(첫 화면): AI 브리핑 > 핵심 숫자 4개 > 먼저 할 일 5곳 | 뜨는 지역 5곳 > 주간 쇼츠 추이 (요약만, 자세한 건 각 화면) */
export function TrendView({ todosResource, areasResource, briefing, isBriefingLoading, onViewSelected, onTodoSelected, onAreaSelected }: TrendViewProps) {
  const { data: todos, error, reload } = todosResource;
  const areas = areasResource.data;
  const isTodosLoading = todos === null && error === null;

  return (
    <>
      <OperatorPageHeader
        title="한눈에 보기"
        subtitle={todos === null ? undefined : `${toDottedDate(todos.periodStart)} ~ ${toDottedDate(todos.periodEnd)} · 분석한 쇼츠 ${formatCount(todos.totalVideoCount)}개`}
      />
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        {briefing !== null && <BriefingCard briefing={briefing} onViewSelected={onViewSelected} />}
        {briefing === null && isBriefingLoading && <BriefingLoadingCard />}
        {error !== null && todos === null && (
          <ErrorState title="한눈에 보기를 불러오지 못했습니다" message={toDashboardErrorText(error)} retryLabel="다시 시도" onRetryRequested={reload} />
        )}
        {isTodosLoading && (
          <p role="status" className="text-base text-text">불러오는 중입니다. 처음 한 번은 최대 1분쯤 걸릴 수 있습니다.</p>
        )}
        {/* 할 일 응답에 기대는 칸은 따로 불러오는 중으로 두고, 뜨는 지역 칸은 자기 응답이 오면 먼저 보임 */}
        {todos !== null && <KeyNumbers keyNumbers={toTrendKeyNumbers(todos, areas)} onViewSelected={onViewSelected} />}
        {isTodosLoading && <Skeleton className="h-40 w-full" />}
        <div className="grid gap-4 xl:grid-cols-2">
          {todos !== null && (
            <PriorityTodoList
              priorityTodos={toPriorityTodos(todos)}
              onTodoSelected={onTodoSelected}
              onAllTodosRequested={() => onViewSelected("todo")}
            />
          )}
          {isTodosLoading && <Skeleton className="h-72 w-full" />}
          <TrendingAreaList
            trendingAreas={toTrendingAreas(areas)}
            mostFeaturedAreas={toMostFeaturedAreas(areas)}
            status={toTrendingAreaCardStatus(areas, areasResource.error !== null)}
            onRetryRequested={areasResource.reload}
            onAreaSelected={onAreaSelected}
            onAllAreasRequested={() => onViewSelected("areas")}
          />
        </div>
        {todos !== null && (
          <ChartPanel title="주간 쇼츠 영상 추이" iconName="activity" periodLabel="최근 3개월" description="목록에 있는 영상의 게시일 기준, 언어별 주간 영상 수">
            <WeeklyVideoChart todos={todos} />
          </ChartPanel>
        )}
        {isTodosLoading && <Skeleton className="h-72 w-full" />}
      </div>
    </>
  );
}
