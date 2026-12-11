"use client";

import { Icon } from "@/design/components/Icon";

import { useState } from "react";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import type { RemoteResource } from "@/core/useRemoteResource";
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
import { CollectionToolsSection } from "./CollectionToolsSection";
import { InterestScoreExplainer } from "./InterestScoreExplainer";
import { TopPlacesAnalysisTable } from "./TopPlacesAnalysisTable";

interface AnalysisViewProps {
  reportResource: RemoteResource<WeeklyReport>;
  weekLabel: string;
  onWeekShiftRequested: (weekOffset: number) => void;
}

const visitSeoulFilterOptions = [
  { value: "all", label: "전체" },
  { value: "missingOnly", label: "없는 곳만" },
];

/** 콘텐츠 분석 화면: 필터 > 숫자 4개 > 관심 지수 설명 > TOP 장소 표 > 아래 카드 3개 > 접힌 수집·연동 도구 */
export function AnalysisView({
  reportResource,
  weekLabel,
  onWeekShiftRequested,
}: AnalysisViewProps) {
  const [filter, setFilter] = useState<AnalysisFilter>({
    category: ALL_FILTER_VALUE,
    language: ALL_FILTER_VALUE,
    visitSeoul: "all",
  });
  const [selectedPlace, setSelectedPlace] = useState<EvidencePlace | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // 패널을 열 때마다 새로 그림 (이전 장소에서 바꾼 표시 상태 초기화)
  const [drawerOpenCount, setDrawerOpenCount] = useState(0);
  const { data: report, error, reload } = reportResource;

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
  // 이름이 같은 장소는 한 줄로 합친 뒤 거르고 자름
  const mergedTopPlaces = report === null ? [] : mergeTopPlacesByName(report.topPlaces);
  const placeRows = selectTopPlaceRows(mergedTopPlaces, filter);

  return (
    <>
      <OperatorPageHeader
        title="콘텐츠 분석"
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
            title="콘텐츠 분석을 불러오지 못했습니다"
            message={toDashboardErrorText(error)}
            retryLabel="다시 시도"
            onRetryRequested={reload}
          />
        )}
        {report === null && error === null && (
          <div role="status" className="flex flex-col gap-4">
            <p className="text-base text-text">콘텐츠 분석을 불러오는 중입니다.</p>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        )}
        {report !== null && isReportEmpty && (
          <EmptyState
            title="이 주에는 아직 분석한 영상이 없습니다"
            description="다른 주로 옮기거나 아래 수집·연동 도구에서 영상을 모아 보세요."
          />
        )}
        {report !== null && !isReportEmpty && (
          <>
            <AnalysisKeyNumbers report={report} />
            <section className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-text"><Icon name="barChart" className="size-5 text-accent-text" />외국인 관심 장소 TOP {placeRows.length}</h2>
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
                  highestInterestScore={findHighestInterestScore(mergedTopPlaces)}
                  onPlaceSelected={onPlaceSelected}
                />
              )}
            </section>
            <AnalysisInsightCards report={report} />
          </>
        )}
        <CollectionToolsSection reportResource={reportResource} weekLabel={weekLabel} />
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
