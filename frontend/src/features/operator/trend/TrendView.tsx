"use client";

import type {
  OperatorAreas,
  OperatorBriefing,
  OperatorTodos,
  OperatorUpdates,
} from "@/api/seoulitOperatorApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import type { RemoteResource } from "@/core/useRemoteResource";
import { ErrorState } from "@/design/components/ErrorState";
import { Skeleton } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { BriefingCard } from "./BriefingCard";
import { toDailyUpdateCounts } from "./trendData";
import {
  AreaCompareChart,
  ChartPanel,
  LanguageShareChart,
  NewsDailyChart,
  TopPlacesChart,
  WeeklyVideoChart,
} from "./TrendCharts";

// 새 소식 그래프를 그리는 데 필요한 최소 날짜 수
const MINIMUM_UPDATE_DAY_COUNT = 3;

interface TrendViewProps {
  todosResource: RemoteResource<OperatorTodos>;
  // 아직 못 불러왔거나 쓸 수 없으면 null (그 그래프는 그리지 않음)
  areas: OperatorAreas | null;
  updates: OperatorUpdates | null;
  briefing: OperatorBriefing | null;
}

interface KeyNumberProps {
  label: string;
  value: string;
  hint: string;
}

function KeyNumber({ label, value, hint }: KeyNumberProps) {
  return (
    <div className="flex flex-col gap-1 rounded-notice border border-border bg-surface px-5 py-4">
      <span className="text-xs font-semibold text-text-muted">{label}</span>
      <span className="text-title font-extrabold tabular-nums text-text">{value}</span>
      <span className="text-xs text-text-muted">{hint}</span>
    </div>
  );
}

/** 동향 화면: AI 브리핑 > 핵심 숫자 4개 > 그래프 (쓸 수 있는 값의 그래프만) */
export function TrendView({ todosResource, areas, updates, briefing }: TrendViewProps) {
  const { data: todos, error, reload } = todosResource;
  const risingAreaCount =
    areas !== null && areas.isAvailable ? areas.areas.filter((area) => area.isRising).length : null;
  // 날짜가 3일 미만이면 변화를 읽을 수 없으므로 그래프를 그리지 않음
  const hasEnoughUpdateDays =
    updates !== null && updates.isAvailable && toDailyUpdateCounts(updates).dates.length >= MINIMUM_UPDATE_DAY_COUNT;
  const todoCount =
    todos === null ? null : todos.newContent.length + todos.verify.length + todos.translate.length + todos.outdated.length;

  return (
    <>
      <OperatorPageHeader
        title="동향"
        subtitle={todos === null ? undefined : `${todos.periodStart} ~ ${todos.periodEnd} · 분석한 쇼츠 ${formatCount(todos.totalVideoCount)}개`}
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
            {briefing !== null && <BriefingCard briefing={briefing} />}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KeyNumber label="분석한 쇼츠" value={formatCount(todos.totalVideoCount)} hint="최근 3개월" />
              <KeyNumber label="지금 할 일" value={formatCount(todoCount)} hint="새로 만들기·확인·번역·갱신" />
              <KeyNumber label="떠오르는 지역" value={risingAreaCount === null ? "-" : formatCount(risingAreaCount)} hint="쇼츠 비율이 방문율의 2배 이상" />
              <KeyNumber label="비짓서울 새 소식" value={updates === null || !updates.isAvailable ? "-" : formatCount(updates.totalCount)} hint="등록·수정·삭제" />
            </div>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <ChartPanel title="주간 쇼츠 영상 추이" description="목록에 있는 영상의 게시일 기준, 언어별 주간 영상 수">
                <WeeklyVideoChart todos={todos} />
              </ChartPanel>
              <ChartPanel title="영상 언어 비중" description="장소에 연결된 영상 수의 언어별 합계">
                <LanguageShareChart todos={todos} />
              </ChartPanel>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {areas !== null && areas.isAvailable && (
                <ChartPanel title="지역별 쇼츠 비율과 방문율" description="▲ 떠오르는 곳, 위가 배수가 높은 순">
                  <AreaCompareChart areas={areas} />
                </ChartPanel>
              )}
              <ChartPanel title="조회수 많은 장소" description="회색은 최근 비짓서울에 등록된 곳">
                <TopPlacesChart todos={todos} />
              </ChartPanel>
            </div>
            {updates !== null && updates.isAvailable && hasEnoughUpdateDays && (
              <ChartPanel title="비짓서울 날짜별 변화" description="등록·수정·삭제 건수 (불러온 새 소식 기준)">
                <NewsDailyChart updates={updates} />
              </ChartPanel>
            )}
          </>
        )}
      </div>
    </>
  );
}
