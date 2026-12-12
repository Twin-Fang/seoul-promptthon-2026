"use client";

import { useCallback, useState } from "react";
import {
  fetchSavedPlaceStatistics,
  type SavedPlaceCategory,
  type SavedPlaceFilter,
  type SavedPlaceStatistics,
} from "@/api/seoulitSavedPlaceApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Chip } from "@/design/components/Chip";
import { DataTable } from "@/design/components/DataTable";
import { ExternalLink } from "@/design/components/ExternalLink";
import { InlineStatus } from "@/design/components/InlineStatus";
import { joinClassNames } from "@/design/joinClassNames";
import { SavedPlaceCategoryChart, SavedPlaceDailyChart } from "./charts/AnalysisCharts";
import { ChartGrid } from "./charts/DashboardChartParts";
import { DashboardSection } from "./DashboardSection";
import { savedPlaceCategoryNames } from "./savedPlaceLabels";
import { SavedPlaceRecordList } from "./SavedPlaceRecordList";

type RankedPlace = SavedPlaceStatistics["topPlaces"][number];

const periodOptions = [
  { label: "전체 기간", value: null },
  { label: "최근 7일", value: 7 },
  { label: "최근 30일", value: 30 },
];

const categoryOptions = [
  { label: "전체 분류", value: null },
  ...Object.entries(savedPlaceCategoryNames).map(([value, label]) => ({
    label,
    value: value as SavedPlaceCategory,
  })),
];

/** 하트 구역: 기간·분류 선택 > 건수 > 많이 저장한 장소 > 전체 기록 */
export function SavedPlacesSection() {
  const [filter, setFilter] = useState<SavedPlaceFilter>({ days: null, category: null });
  const fetchStatistics = useCallback(() => fetchSavedPlaceStatistics(filter), [filter]);
  const statisticsResource = useRemoteResource(fetchStatistics);

  return (
    <DashboardSection
      sectionId="saved"
      title="하트를 받은 장소"
      description="여행자가 결과 화면의 근처 카드에서 하트를 누른 장소입니다. 해제한 하트는 빠지고, 90일이 지나면 삭제됩니다."
      resource={statisticsResource}
      isOptionalFeature
    >
      {(statistics) => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <FilterChips
              label="기간"
              options={periodOptions}
              selected={filter.days}
              onSelected={(days) => setFilter({ ...filter, days })}
            />
            <FilterChips
              label="분류"
              options={categoryOptions}
              selected={filter.category}
              onSelected={(category) => setFilter({ ...filter, category })}
            />
          </div>
          {statistics.totalCount === 0 ? (
            <InlineStatus tone="info" isMuted>
              이 조건에 받은 하트가 없습니다
            </InlineStatus>
          ) : (
            <>
              <SavedPlaceSummary statistics={statistics} />
              <TopSavedPlacesTable topPlaces={statistics.topPlaces} />
              <SavedPlaceRecordList key={`${filter.days}.${filter.category}`} filter={filter} />
            </>
          )}
        </div>
      )}
    </DashboardSection>
  );
}

interface FilterChipsProps<Value> {
  label: string;
  options: Array<{ label: string; value: Value }>;
  selected: Value;
  onSelected: (value: Value) => void;
}

function FilterChips<Value>({ label, options, selected, onSelected }: FilterChipsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Chip
          key={option.label}
          aria-pressed={option.value === selected}
          className={joinClassNames(option.value === selected && "border-solid border-text bg-surface-muted font-semibold")}
          onClick={() => onSelected(option.value)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

function SavedPlaceSummary({ statistics }: { statistics: SavedPlaceStatistics }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">
        하트 {statistics.totalCount}건 · 장소 {statistics.placeCount}곳 · 누른 브라우저 {statistics.visitorCount}개
      </p>
      <ChartGrid>
        <SavedPlaceCategoryChart statistics={statistics} />
        <SavedPlaceDailyChart statistics={statistics} />
      </ChartGrid>
    </div>
  );
}

function TopSavedPlacesTable({ topPlaces }: { topPlaces: RankedPlace[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-text">많이 저장한 장소</h3>
      <DataTable paginationName="saved-places"
        caption="많이 저장한 장소 순위"
        columns={[
          { columnKey: "rank", header: "순위", renderCell: (place: RankedPlace) => topPlaces.indexOf(place) + 1 },
          { columnKey: "placeName", header: "장소", renderCell: (place) => place.placeName },
          {
            columnKey: "category",
            header: "분류",
            renderCell: (place) => savedPlaceCategoryNames[place.category],
            isHiddenOnSmallScreen: true,
          },
          {
            columnKey: "videos",
            header: "나온 영상",
            renderCell: (place) => <SourceVideoLinks videos={place.videos} />,
            isHiddenOnSmallScreen: true,
          },
          { columnKey: "count", header: "하트", renderCell: (place) => place.count, isNumeric: true },
        ]}
        rows={topPlaces}
        getRowKey={(place) => place.placeName}
      />
    </div>
  );
}

// 영상 제목 > 그 영상의 결과 화면
function SourceVideoLinks({ videos }: { videos: RankedPlace["videos"] }) {
  if (videos.length === 0) {
    return <span className="text-text-muted">-</span>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {videos.map((video) => (
        <li key={video.shareId} className="break-words">
          <ExternalLink externalUrl={video.url}>{video.title ?? "제목 없는 영상"}</ExternalLink>
          <span className="text-text-muted"> · {video.count}건</span>
        </li>
      ))}
    </ul>
  );
}
