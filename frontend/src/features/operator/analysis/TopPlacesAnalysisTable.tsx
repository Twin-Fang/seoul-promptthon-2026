import type { CSSProperties } from "react";
import type { TopPlace } from "@/api/seoulitApiTypes";
import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { formatCount } from "@/core/seoulitFormatters";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { MeterBar } from "@/design/components/MeterBar";
import { LanguageChip } from "../LanguageChip";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import type { TodoStatus } from "../todo/todoStatus";
import {
  formatLikeRatio,
  sumPlaceEngagement,
  toInterestIndex,
  toTopLanguageCodes,
  toVisitSeoulStatus,
  type VisitSeoulStatus,
} from "./analysisData";

interface TopPlacesAnalysisTableProps {
  places: TopPlace[];
  // 막대 100 기준: 필터와 상관없이 리포트 전체의 최고 점수
  highestInterestScore: number;
  onPlaceSelected: (place: TopPlace) => void;
}

// 분석 화면의 비짓서울 상태 > 할 일 화면과 같은 상태 (같은 색·아이콘) 와 마우스 설명
const visitSeoulBadgeByStatus: Record<
  VisitSeoulStatus,
  { status: TodoStatus; title: string }
> = {
  registered: { status: "registered", title: "모든 언어판이 있습니다" },
  needsTranslation: { status: "translate", title: "등록돼 있지만 빠진 언어판이 있습니다" },
  missing: { status: "none", title: "비짓서울에서 찾지 못했습니다" },
};

/** 행마다 조금씩 늦게 떠오르는 감싸개 */
function StaggeredCell({ order, children }: { order: number; children: React.ReactNode }) {
  return (
    <div
      className="seoulit-stagger animate-rise"
      style={{ "--seoulit-stagger-order": order } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** TOP 장소 표: 관심 지수(최고 100)와 원본 숫자(영상·반응·제출·언어·비짓서울), 행을 누르면 근거 영상 */
export function TopPlacesAnalysisTable({
  places,
  highestInterestScore,
  onPlaceSelected,
}: TopPlacesAnalysisTableProps) {
  const orderByPlaceKey = new Map(places.map((place, placeOrder) => [place.placeKey, placeOrder]));
  const readOrder = (place: TopPlace) => orderByPlaceKey.get(place.placeKey) ?? 0;

  const columns: Array<DataTableColumn<TopPlace>> = [
    {
      columnKey: "rank",
      header: "순위",
      isNumeric: true,
      renderCell: (place) => (
        <StaggeredCell order={readOrder(place)}>
          <span className="text-xs font-semibold text-text-muted tabular-nums">{readOrder(place) + 1}</span>
        </StaggeredCell>
      ),
    },
    {
      columnKey: "place",
      header: "장소",
      renderCell: (place) => (
        <StaggeredCell order={readOrder(place)}>
          <div className="min-w-36">
            <p className="font-semibold break-words text-text">{place.displayName}</p>
            {place.category !== null && (
              <p className="text-xs text-text-muted"><OperatorCategoryLabel category={place.category} /></p>
            )}
          </div>
        </StaggeredCell>
      ),
    },
    {
      columnKey: "interestIndex",
      header: "관심 지수",
      renderCell: (place) => {
        const interestIndex = toInterestIndex(place.interestScore, highestInterestScore);
        return (
          <div className="flex min-w-40 items-center gap-3">
            <span className="w-9 shrink-0 text-right text-lg font-extrabold text-text tabular-nums">{interestIndex}</span>
            <MeterBar fillRatio={interestIndex / 100} label={`관심 지수 ${interestIndex}`} />
          </div>
        );
      },
    },
    {
      columnKey: "videoCount",
      header: "영상",
      isNumeric: true,
      renderCell: (place) => formatCount(place.videoCount),
    },
    {
      columnKey: "viewCount",
      header: "조회수",
      isNumeric: true,
      renderCell: (place) => formatCount(sumPlaceEngagement(place, "viewCount")),
    },
    {
      columnKey: "likeCount",
      header: "좋아요",
      isNumeric: true,
      renderCell: (place) => formatCount(sumPlaceEngagement(place, "likeCount")),
    },
    {
      columnKey: "likeRatio",
      header: "좋아요 비율",
      isNumeric: true,
      renderCell: (place) => formatLikeRatio(place),
    },
    {
      columnKey: "commentCount",
      header: "댓글",
      isNumeric: true,
      renderCell: (place) => formatCount(sumPlaceEngagement(place, "commentCount")),
    },
    {
      columnKey: "languages",
      header: "언어",
      isHiddenOnSmallScreen: true,
      renderCell: (place) => (
        <div className="flex flex-wrap gap-1">
          {toTopLanguageCodes(place.languageShare).map((languageCode) => (
            <LanguageChip key={languageCode} languageCode={languageCode} />
          ))}
        </div>
      ),
    },
    {
      columnKey: "visitSeoul",
      header: "비짓서울",
      renderCell: (place) => {
        const badge = visitSeoulBadgeByStatus[toVisitSeoulStatus(place)];
        return <VisitSeoulStatusBadge status={badge.status} title={badge.title} />;
      },
    },
  ];

  return (
    <DataTable paginationName="analysis-top-places"
      caption={`관심 장소 상위 ${places.length}곳`}
      columns={columns}
      rows={places}
      getRowKey={(place) => place.placeKey}
      onRowSelected={onPlaceSelected}
      appearance="card"
    />
  );
}
