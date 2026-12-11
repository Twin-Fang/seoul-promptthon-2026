import type { OutsideArea, TrendArea } from "@/api/seoulitOperatorApiTypes";
import { Badge } from "@/design/components/Badge";
import { MeterBar } from "@/design/components/MeterBar";
import { joinClassNames } from "@/design/joinClassNames";
import { toAreaCategoryLabel } from "./areaCategoryName";
import { isNewlyAppearedForRanking, toGrowthArrow, toOverviewOrder, toTopCategoryText } from "./areaDisplay";
import { NEWLY_APPEARED_LABEL, toGrowthText, toPeriodChangeText } from "./areaGrowth";

interface AreaOverviewTableProps {
  areas: TrendArea[];
  outsideAreas: OutsideArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
}

const HEADER_CELL_CLASS_NAME = "px-4 py-3 text-left text-sm font-bold text-text-muted";

/** 전체 지역 한눈에: 지역, 쇼츠 막대, 이전 4주 대비(급상승만 ▲, 표본 적으면 배수 대신 "표본 적음"), 많은 분류. 행을 누르면 지도·패널이 따라옴 */
export function AreaOverviewTable({ areas, outsideAreas, selectedName, onAreaSelected }: AreaOverviewTableProps) {
  const orderedAreas = toOverviewOrder(areas);
  const highestVideoCount = Math.max(...areas.map((area) => area.videoCount), 1);
  return (
    <section className="flex flex-col gap-4 rounded-notice border border-border bg-surface p-5">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-lg font-extrabold text-text">전체 지역 한눈에</h2>
        <p className="text-sm text-text-muted">행을 누르면 지도와 오른쪽 패널이 따라옵니다</p>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={HEADER_CELL_CLASS_NAME}>지역</th>
              <th scope="col" className={HEADER_CELL_CLASS_NAME}>쇼츠 (8주)</th>
              <th scope="col" className={joinClassNames(HEADER_CELL_CLASS_NAME, "text-right")}>이전 4주 대비</th>
              <th scope="col" className={joinClassNames(HEADER_CELL_CLASS_NAME, "min-w-32")}>많은 분류</th>
            </tr>
          </thead>
          <tbody>
            {orderedAreas.map((area) => {
              const growthArrow = toGrowthArrow(area);
              return (
                <tr
                  key={area.name}
                  aria-selected={area.name === selectedName}
                  onClick={() => onAreaSelected(area.name)}
                  className={joinClassNames(
                    "cursor-pointer border-b border-border transition-colors duration-(--seoulit-duration-fast) last:border-b-0 hover:bg-surface-muted",
                    area.name === selectedName && "bg-accent-soft/30",
                  )}
                >
                  <td className="px-4 py-3 text-base font-bold whitespace-nowrap text-text">
                    <span className="mr-2">{area.name}</span>
                    {area.isRising && <Badge tone="alert">급상승</Badge>}
                    {isNewlyAppearedForRanking(area) && <Badge tone="neutral">{NEWLY_APPEARED_LABEL}</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="grid grid-cols-[2rem_minmax(4rem,1fr)] items-center gap-2">
                      <span className="text-base font-bold text-text tabular-nums">{area.videoCount}</span>
                      <MeterBar fillRatio={area.videoCount / highestVideoCount} label={`${area.name} 쇼츠 ${area.videoCount}개`} />
                    </div>
                  </td>
                  <td
                    className={joinClassNames(
                      "px-4 py-3 text-right text-base font-bold whitespace-nowrap tabular-nums",
                      area.isRising ? "text-accent-text" : "text-text-muted",
                    )}
                  >
                    <span className="block">{growthArrow !== "" && `${growthArrow} `}{toGrowthText(area)}</span>
                    <span className="block text-xs font-normal text-text-muted">{toPeriodChangeText(area)}</span>
                  </td>
                  <td className="min-w-32 px-4 py-3 text-base whitespace-nowrap text-text">{toTopCategoryText(area, toAreaCategoryLabel) ?? "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {outsideAreas.length > 0 && (
        <p className="text-sm text-text-muted">
          지도에 없는 지역 {outsideAreas.length}곳(좌표 없음): {outsideAreas.map((outsideArea) => `${outsideArea.name} ${outsideArea.videoCount}개`).join(", ")}
        </p>
      )}
    </section>
  );
}
