import type { CSSProperties } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { BarList } from "@/design/components/BarList";
import { ErrorState } from "@/design/components/ErrorState";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { toGrowthText } from "../areas/areaGrowth";
import { ChartPanel } from "../ChartPanel";
import type { TrendingAreaCardStatus } from "./trendSummary";

interface TrendingAreaListProps {
  trendingAreas: TrendArea[];
  // 뜨는 지역이 없을 때 대신 보이는, 영상이 많이 나온 지역
  mostFeaturedAreas: TrendArea[];
  // 불러오는 중·실패·데이터 서버 답 없음을 빈 목록과 구분
  status: TrendingAreaCardStatus;
  onRetryRequested: () => void;
  // 지역을 누르면 뜨는 지역 화면에서 그 지역을 고른 채로 엶
  onAreaSelected: (areaName: string) => void;
  onAllAreasRequested: () => void;
}

// 이 순위까지는 번호에 색을 입힘
const HIGHLIGHTED_RANK_COUNT = 3;

// 뜨는 지역이 없고 영상 많은 지역을 대신 보일 때의 보조 글 (뜨는 지역 보조 글은 이때 거짓이 됨)
const MOST_FEATURED_DESCRIPTION = "지금 뜨는 지역은 없습니다. 최근 8주 영상이 많이 나온 지역입니다";

/** 뜨는 지역 5곳: 급상승 먼저, 이어서 새로 등장 (이전 4주 → 최근 4주 영상 수 변화), 누르면 그 지역. 없으면 영상 많은 지역을 회색 막대로 */
export function TrendingAreaList({ trendingAreas, mostFeaturedAreas, status, onRetryRequested, onAreaSelected, onAllAreasRequested }: TrendingAreaListProps) {
  const highestIncrease = Math.max(...trendingAreas.map((area) => area.recentVideoCount - area.previousVideoCount), 1);
  const hasMostFeaturedFallback = trendingAreas.length === 0 && status === "ready" && mostFeaturedAreas.length > 0;
  const trendingAreaPanel = (
    <ChartPanel
      title="뜨는 지역"
      iconName="mapPin"
      description={hasMostFeaturedFallback ? MOST_FEATURED_DESCRIPTION : "이전 4주 → 최근 4주 영상 수 변화, 급상승 먼저"}
    >
      {hasMostFeaturedFallback ? (
        <BarList
          chartLabel="최근 8주 영상이 많이 나온 지역"
          items={mostFeaturedAreas.map((area) => ({
            itemKey: area.name,
            label: area.name,
            value: area.videoCount,
            valueText: `${area.videoCount}개`,
            isMuted: true,
          }))}
        />
      ) : trendingAreas.length === 0 ? (
        <AreaStatusMessage status={status} onRetryRequested={onRetryRequested} />
      ) : (
        <ol className="flex flex-1 flex-col divide-y divide-border">
          {trendingAreas.map((area, index) => (
            <li key={area.name} className="flex flex-1">
              <button
                type="button"
                onClick={() => onAreaSelected(area.name)}
                className="grid min-h-14 w-full grid-cols-[1.25rem_minmax(0,6rem)_1fr_auto] items-center gap-3 rounded-control py-2.5 text-left text-sm transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted"
              >
                <span
                  className={joinClassNames(
                    "grid size-5 place-items-center rounded-full text-xs font-extrabold tabular-nums",
                    index < HIGHLIGHTED_RANK_COUNT ? "bg-accent/15 text-accent-text" : "text-text-muted",
                  )}
                >
                  {index + 1}
                </span>
                <span className="truncate font-bold text-text" title={area.name}>{area.name}</span>
                <span className="h-2 overflow-hidden bg-border">
                  <span
                    aria-hidden
                    style={{ width: `${(Math.max(area.recentVideoCount - area.previousVideoCount, 0) / highestIncrease) * 100}%`, "--seoulit-stagger-order": index } as CSSProperties}
                    className="seoulit-stagger block h-full origin-left animate-grow-x bg-accent"
                  />
                </span>
                <span className="text-sm font-bold whitespace-nowrap text-accent-text tabular-nums">{toGrowthText(area)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={onAllAreasRequested}
        className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-notice border border-border bg-surface text-sm font-bold text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px"
      >
        지도로 보기<Icon name="chevronRight" className="size-4" />
      </button>
    </ChartPanel>
  );
  // 뜨는 지역이 없을 때(대체 목록·안내 한 줄)는 줄이 적어서, 옆 카드 높이에 맞춰 늘리지 않고 내용만큼만 차지 (큰 빈 공간 방지)
  return trendingAreas.length === 0 ? <div className="flex flex-col xl:self-start">{trendingAreaPanel}</div> : trendingAreaPanel;
}

// 목록이 비었을 때의 안내: 불러오는 중 / 실패(다시 시도) / 데이터 서버 답 없음 / 정말 없음
function AreaStatusMessage({ status, onRetryRequested }: { status: TrendingAreaCardStatus; onRetryRequested: () => void }) {
  if (status === "failed") {
    return <ErrorState title="뜨는 지역을 불러오지 못했습니다" message="잠시 뒤 다시 시도해 주세요" retryLabel="다시 시도" onRetryRequested={onRetryRequested} />;
  }
  const messageByStatus = {
    loading: "지역을 불러오는 중입니다",
    unavailable: "지역 데이터를 지금 받을 수 없습니다",
    ready: "지금 뜨는 지역이 없습니다",
  } as const;
  return <p className="py-6 text-sm text-text-muted">{messageByStatus[status]}</p>;
}
