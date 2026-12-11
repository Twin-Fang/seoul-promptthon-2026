import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { createBubbleElement, type BubbleElement } from "./areaBubbleElement";
import { toCategoryVideoCount } from "./areaDisplay";
import { toDeltaText, toPeriodChangeText } from "./areaGrowth";
import { toBubbleRadius } from "./bubbleRadius";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";

/** 원 옆 이름에 붙일 증가량 (늘었을 때만) */
export function toBubbleDeltaText(area: TrendArea): string {
  return area.recentVideoCount > area.previousVideoCount ? toDeltaText(area) : "";
}

// 지도 원 조각 묶음: 지역마다 만들고, 분류·선택에 맞춰 크기·숫자·색을 바꿈

/** 지역마다 원 조각 만들기 (이름 > 조각) */
export function createBubbleElements(
  areas: readonly TrendArea[],
  onAreaSelected: (name: string) => void,
): Map<string, BubbleElement> {
  return new Map(
    areas.map((area) => [area.name, createBubbleElement(area.name, () => onAreaSelected(area.name))]),
  );
}

/** 분류·선택을 원 조각에 반영 (크기는 고른 분류의 최대 쇼츠 수 기준) */
export function applyBubbleStates(
  bubbles: ReadonlyMap<string, BubbleElement>,
  { areas, selectedName, categoryName, visibleLabelNames }: Pick<AreaBubbleMapProps, "areas" | "selectedName" | "categoryName"> & {
    // 이름을 보일 지역 (없으면 전부)
    visibleLabelNames?: ReadonlySet<string>;
  },
): void {
  const maximumCount = Math.max(...areas.map((area) => toCategoryVideoCount(area, categoryName)), 0);
  for (const area of areas) {
    const count = toCategoryVideoCount(area, categoryName);
    bubbles.get(area.name)?.update({
      count,
      radiusRem: toBubbleRadius(count, maximumCount),
      isRising: area.isRising,
      isGrowing: area.recentVideoCount > area.previousVideoCount,
      isSelected: area.name === selectedName,
      isLabelVisible: visibleLabelNames === undefined || visibleLabelNames.has(area.name),
      deltaText: toBubbleDeltaText(area),
      changeText: toPeriodChangeText(area),
    });
  }
}
