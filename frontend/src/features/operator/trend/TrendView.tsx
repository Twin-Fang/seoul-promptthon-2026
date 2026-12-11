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
import { OperatorPageHeader } from "../OperatorPageHeader";
import { toDottedDate } from "../todo/todoFormatters";
import type { OperatorView } from "../operatorNavigation";
import { BriefingCard } from "./BriefingCard";
import { KeyNumbers } from "./KeyNumbers";
import { LanguageComparison } from "./LanguageComparison";
import { RisingAreaRanking } from "./RisingAreaRanking";
import { ChartPanel, TopPlacesChart, WeeklyVideoChart } from "./TrendCharts";
import { toLanguageComparison, toRisingAreaRanking, toTrendKeyNumbers } from "./trendSummary";
import { UsageSection } from "./UsageSection";

interface TrendViewProps {
  todosResource: RemoteResource<OperatorTodos>;
  // 뜨는 지역은 뒤에서 불러오므로 아직 못 불러왔으면 data 가 null (그 구역은 비어 있음으로 그림)
  areasResource: RemoteResource<OperatorAreas>;
  briefing: OperatorBriefing | null;
  onViewSelected: (view: OperatorView) => void;
}

/** 동향 화면(첫 화면): 핵심 숫자 4개 > AI 브리핑 > 추이·급상승 > 언어·인기 장소 > 이용자 */
export function TrendView({ todosResource, areasResource, briefing, onViewSelected }: TrendViewProps) {
  const { data: todos, error, reload } = todosResource;
  const areas = areasResource.data;

  return (
    <>
      <OperatorPageHeader
        title="동향"
        subtitle={todos === null ? undefined : `${toDottedDate(todos.periodStart)} ~ ${toDottedDate(todos.periodEnd)} · 분석한 쇼츠 ${formatCount(todos.totalVideoCount)}개`}
      />
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        {error !== null && todos === null && (
          <ErrorState title="동향을 불러오지 못했습니다" message={toDashboardErrorText(error)} retryLabel="다시 시도" onRetryRequested={reload} />
        )}
        {todos === null && error === null && (
          <div role="status" className="flex flex-col gap-4">
            <p className="text-base text-text">동향을 불러오는 중입니다. 최대 1분쯤 걸릴 수 있습니다.</p>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        )}
        {todos !== null && (
          <>
            <KeyNumbers keyNumbers={toTrendKeyNumbers(todos, areas)} onViewSelected={onViewSelected} />
            {briefing !== null && <BriefingCard briefing={briefing} onViewSelected={onViewSelected} />}
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <ChartPanel title="주간 쇼츠 영상 추이" description="목록에 있는 영상의 게시일 기준, 언어별 주간 영상 수">
                <WeeklyVideoChart todos={todos} />
              </ChartPanel>
              <RisingAreaRanking rankedAreas={toRisingAreaRanking(areas)} onViewSelected={onViewSelected} />
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              <LanguageComparison entries={toLanguageComparison(todos)} />
              <ChartPanel title="조회수 많은 장소" description="회색은 최근 비짓서울에 등록된 곳">
                <TopPlacesChart todos={todos} />
              </ChartPanel>
            </div>
            <UsageSection />
          </>
        )}
      </div>
    </>
  );
}
