"use client";

import { Icon } from "@/design/components/Icon";

import { useMemo, useState } from "react";
import { fetchEngineStatus } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { Skeleton } from "@/design/components/Skeleton";
import { isWeeklyReportEmpty } from "@/features/dashboard/dashboardChartData";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import {
  EvidenceVideosDrawer,
  type EvidencePlace,
} from "@/features/dashboard/EvidenceVideosDrawer";
import { mergeTopPlacesByName } from "../placeNameMerge";
import { ReportTools } from "@/features/dashboard/ReportTools";
import { WeekControls } from "@/features/dashboard/WeekControls";
import { FilterChipGroup, OperatorFilterBar } from "../OperatorFilterBar";
import { toDottedDate } from "../todo/todoFormatters";
import { OperatorPageHeader } from "../OperatorPageHeader";
import {
  ALL_FILTER_VALUE,
  findHighestInterestScore,
  listCategoryCodes,
  selectTopPlaceRows,
  type AnalysisFilter,
  type VisitSeoulFilter,
} from "./analysisData";
import { AnalysisInsightCards } from "./AnalysisInsightCards";
import { AnalysisKeyNumbers } from "./AnalysisKeyNumbers";
import { ChartPanel } from "../ChartPanel";
import { InterestScoreExplainer } from "./InterestScoreExplainer";
import { TopPlacesAnalysisTable } from "./TopPlacesAnalysisTable";
import { LanguageRatioChart } from "./LanguageRatioChart";
import { PlaceStatusRatioChart } from "./PlaceStatusRatioChart";
import { TopViewedPlacesChart } from "./TopViewedPlacesChart";
import { UsageSection } from "./UsageSection";

interface AnalysisViewProps {
  reportResource: RemoteResource<WeeklyReport>;
  // 최근 3개월 할 일 응답 (조회수 많은 장소 그래프용, 아직 못 불러왔거나 실패하면 null 이라 그 칸은 그리지 않음)
  todos: OperatorTodos | null;
  weekLabel: string;
  onWeekShiftRequested: (weekOffset: number) => void;
}

const visitSeoulFilterOptions = [
  { value: "all", label: "전체" },
  { value: "missingOnly", label: "미등록만" },
];

/** 쇼츠 분석 화면: 필터 > 보고서 내려받기 > 숫자 4개 > TOP 장소 표(관심 지수 설명 접힘) > 카드 5개 > 조회수 많은 장소(3개월) > 이용자 */
export function AnalysisView({
  reportResource,
  todos,
  weekLabel,
  onWeekShiftRequested,
}: AnalysisViewProps) {
  // AI 요약 버튼을 미리 막는 데 씀
  const engineStatusResource = useRemoteResource(fetchEngineStatus);
  const [filter, setFilter] = useState<AnalysisFilter>({
    category: ALL_FILTER_VALUE,
    language: ALL_FILTER_VALUE,
    visitSeoul: "all",
  });
  const [selectedPlace, setSelectedPlace] = useState<EvidencePlace | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // 패널을 열 때마다 새로 그림 (이전 장소에서 바꾼 표시 상태 초기화)
  const [drawerOpenCount, setDrawerOpenCount] = useState(0);
  const { data: fetchedReport, error, reload } = reportResource;
  // 이름이 같은 장소는 한 줄로 합친 리포트 (숫자·표·카드가 모두 같은 합친 값을 씀)
  const report = useMemo(
    () =>
      fetchedReport === null
        ? null
        : { ...fetchedReport, topPlaces: mergeTopPlacesByName(fetchedReport.topPlaces) },
    [fetchedReport],
  );

  const onPlaceSelected = (place: EvidencePlace) => {
    setSelectedPlace(place);
    setDrawerOpenCount((previousCount) => previousCount + 1);
    setIsDrawerOpen(true);
  };

  const onDrawerCloseRequested = (hasMismatchChanged: boolean) => {
    setIsDrawerOpen(false);
    if (hasMismatchChanged) {
      reload();
    }
  };

  const categoryOptions = [
    { value: ALL_FILTER_VALUE, label: "전체" },
    ...(report === null ? [] : listCategoryCodes(report.topPlaces)).map((categoryCode) => ({
      value: categoryCode,
      label: toCategoryName(categoryCode, "ko"),
    })),
  ];
  const languageOptions = [
    { value: ALL_FILTER_VALUE, label: "전체" },
    ...Object.keys(report?.videoCounts.byLanguage ?? {}).map((languageCode) => ({
      value: languageCode,
      label: toKoreanLanguageName(languageCode),
    })),
  ];
  const isReportEmpty = report !== null && isWeeklyReportEmpty(report);
  const placeRows = report === null ? [] : selectTopPlaceRows(report.topPlaces, filter);

  return (
    <>
      <OperatorPageHeader
        title="쇼츠 분석"
        subtitle={`${toDottedDate(weekLabel)} · 외국인이 쇼츠로 보는 서울 · 어떤 장소·주제·채널이 반응을 얻는지`}
        actions={
          <WeekControls
            report={report}
            isFetching={reportResource.isFetching}
            onWeekShiftRequested={onWeekShiftRequested}
          />
        }
      />
      {report !== null && !isReportEmpty && (
        <OperatorFilterBar>
          <FilterChipGroup
            groupLabel="분류"
            options={categoryOptions}
            selectedValue={filter.category}
            onValueSelected={(category) => setFilter({ ...filter, category })}
          />
          <FilterChipGroup
            groupLabel="언어"
            options={languageOptions}
            selectedValue={filter.language}
            onValueSelected={(language) => setFilter({ ...filter, language })}
          />
          <FilterChipGroup
            groupLabel="비짓서울"
            options={visitSeoulFilterOptions}
            selectedValue={filter.visitSeoul}
            onValueSelected={(visitSeoul) =>
              setFilter({ ...filter, visitSeoul: visitSeoul as VisitSeoulFilter })
            }
          />
        </OperatorFilterBar>
      )}
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        {error !== null && report === null && (
          <ErrorState
            title="쇼츠 분석을 불러오지 못했습니다"
            message={toDashboardErrorText(error)}
            retryLabel="다시 시도"
            onRetryRequested={reload}
          />
        )}
        {report === null && error === null && (
          <div role="status" className="flex flex-col gap-4">
            <p className="text-base text-text">쇼츠 분석을 불러오는 중입니다.</p>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        )}
        {report !== null && isReportEmpty && (
          <EmptyState
            title="이 주에는 아직 분석한 영상이 없습니다"
            description="다른 주로 옮기거나 왼쪽 관리 설정 메뉴에서 영상을 모아 보세요."
          />
        )}
        {report !== null && !isReportEmpty && (
          <>
            <ReportTools
              weekStart={report.weekStart}
              isSummaryAvailable={engineStatusResource.data?.keys.isLlmConfigured !== false}
            />
            <AnalysisKeyNumbers report={report} contentInsights={todos?.contentInsights ?? null} />
            <section className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-text"><Icon name="barChart" className="size-5 text-accent-text" />관심 장소 상위 {placeRows.length}곳</h2>
                <p className="text-xs text-text-muted">관심 지수 순입니다. 장소를 선택하면 근거 영상을 볼 수 있습니다.</p>
              </div>
              <InterestScoreExplainer interestScoreFormula={report.interestScoreFormula} />
              {placeRows.length === 0 ? (
                <p className="py-6 text-center text-sm text-text-muted">고른 조건에 맞는 장소가 없습니다</p>
              ) : (
                <TopPlacesAnalysisTable
                  // 조건이 바뀌면 행이 다시 차례로 나타남
                  key={`${filter.category}:${filter.language}:${filter.visitSeoul}`}
                  places={placeRows}
                  highestInterestScore={findHighestInterestScore(report.topPlaces)}
                  onPlaceSelected={onPlaceSelected}
                />
              )}
            </section>
            <AnalysisInsightCards report={report} />
            {todos !== null && (
              <>
                <ChartPanel title="조회수 많은 장소" iconName="eye" periodLabel="최근 3개월" description="장소가 나온 영상의 조회수 합입니다. 같은 영상에만 나온 장소는 한 줄로 묶었습니다. 회색은 비짓서울에 등록된 곳입니다">
                  <TopViewedPlacesChart contentInsights={todos.contentInsights} />
                </ChartPanel>
                <div className="grid gap-4 lg:grid-cols-2">
                  <ChartPanel title="영상 언어 비율" iconName="globe" periodLabel="최근 3개월" description="같은 영상은 한 번만 셌습니다">
                    <LanguageRatioChart languageRatios={todos.contentInsights.languageRatios} />
                  </ChartPanel>
                  <ChartPanel title="장소 상태 비율" iconName="mapPin" periodLabel="최근 3개월" description="비짓서울 조회를 마친 장소만 셌습니다">
                    <PlaceStatusRatioChart placeStatusRatios={todos.contentInsights.placeStatusRatios} />
                  </ChartPanel>
                </div>
              </>
            )}
            <UsageSection />
          </>
        )}
      </div>
      <EvidenceVideosDrawer
        key={drawerOpenCount}
        isOpen={isDrawerOpen}
        place={selectedPlace}
        onCloseRequested={onDrawerCloseRequested}
      />
    </>
  );
}
