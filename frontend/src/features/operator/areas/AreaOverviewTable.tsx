import type { OutsideArea, TrendArea } from "@/api/seoulitOperatorApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { Icon } from "@/design/components/Icon";
import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { isNewlyAppearedForRanking, toGrowthIndicator, toLinePoints, toOverviewOrder, toTopAreaCategory } from "./areaDisplay";
import { NEWLY_APPEARED_LABEL, toAreaChange, toDeltaText } from "./areaGrowth";

interface AreaOverviewTableProps {
  areas: TrendArea[];
  outsideAreas: OutsideArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
}

const SPARKLINE_WIDTH = 76;
const SPARKLINE_HEIGHT = 24;

function AreaSparkline({ counts }: { counts: number[] }) {
  if (counts.length === 0) return <span className="text-text-muted">—</span>;
  const points = toLinePoints(counts, SPARKLINE_WIDTH, SPARKLINE_HEIGHT, 3);
  const lastPoint = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`} className="inline-block w-19 text-accent-text" role="img" aria-label={`오래된 주부터 쇼츠 ${counts.join(", ")}개`}>
      <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={lastPoint.x} cy={lastPoint.y} r="2" fill="currentColor" />
    </svg>
  );
}

/** 전체 지역은 지도와 같은 선택 상태를 사용하고 이전 기간 건수를 함께 비교한다. */
export function AreaOverviewTable({ areas, outsideAreas, selectedName, onAreaSelected }: AreaOverviewTableProps) {
  const orderedAreas = toOverviewOrder(areas);
  const rankByName = new Map(orderedAreas.map((area, rank) => [area.name, rank + 1]));
  const columns: DataTableColumn<TrendArea>[] = [
    { columnKey: "rank", header: "순위", isNumeric: true, renderCell: (area) => rankByName.get(area.name) },
    {
      columnKey: "area", header: "지역",
      renderCell: (area) => (
        <div className="flex min-w-28 flex-wrap items-center gap-1.5 font-bold text-text">
          <span>{area.name}</span>
          {area.isRising && <Badge tone="alert">급상승</Badge>}
          {isNewlyAppearedForRanking(area) && <Badge tone="neutral">{NEWLY_APPEARED_LABEL}</Badge>}
        </div>
      ),
    },
    { columnKey: "total", header: "8주 합계", isNumeric: true, renderCell: (area) => formatCount(area.videoCount) },
    { columnKey: "previous", header: "이전 4주", isNumeric: true, renderCell: (area) => formatCount(area.previousVideoCount) },
    { columnKey: "recent", header: "최근 4주", isNumeric: true, renderCell: (area) => formatCount(area.recentVideoCount) },
    {
      columnKey: "change", header: "변동", isNumeric: true,
      renderCell: (area) => {
        const { label, direction } = toAreaChange(area);
        const indicator = toGrowthIndicator(area);
        return (
          <span className={`inline-flex items-center gap-1 font-bold ${area.isRising ? "text-accent-text" : "text-text-muted"}`}
            aria-label={`${direction === "up" ? "증가" : direction === "down" ? "감소" : "보합"} ${label}`}>
            {indicator !== "none" && <Icon name="arrowUpRight" className={indicator === "down" ? "size-4 rotate-90" : "size-4"} />}
            {label}
            <span className="font-normal text-text-muted">({toDeltaText(area)})</span>
          </span>
        );
      },
    },
    { columnKey: "trend", header: "주별 추이", isNumeric: true, renderCell: (area) => <AreaSparkline counts={area.weeklyVideoCounts} /> },
    {
      columnKey: "category", header: "대표 분류",
      renderCell: (area) => {
        const topCategory = toTopAreaCategory(area);
        return topCategory ? (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <OperatorCategoryLabel category={topCategory[0]} />
            <span className="text-text-muted tabular-nums">{formatCount(topCategory[1])}건</span>
          </span>
        ) : <span className="text-text-muted">—</span>;
      },
    },
  ];

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-text">
          <Icon name="mapPin" className="size-5 text-accent-text" />
          전체 지역 한눈에
        </h2>
        <p className="text-sm text-text-muted">지역을 선택하면 지도와 상세 정보가 함께 바뀝니다.</p>
      </header>
      <DataTable paginationName="area-overview" caption="최근 8주 지역별 쇼츠 수와 대표 분류" columns={columns} rows={orderedAreas}
        getRowKey={(area) => area.name} onRowSelected={(area) => onAreaSelected(area.name)}
        isRowSelected={(area) => area.name === selectedName} appearance="card" />
      {outsideAreas.length > 0 && (
        <p className="text-sm text-text-muted">
          지도 좌표가 없는 지역 {outsideAreas.length}곳 · {outsideAreas.map((area) => `${area.name} ${formatCount(area.videoCount)}개`).join(", ")}
        </p>
      )}
    </section>
  );
}
