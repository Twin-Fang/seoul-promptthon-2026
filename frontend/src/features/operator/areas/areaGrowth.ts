/**
 * 뜨는 지역의 증가 표현: 이전 4주 > 최근 4주 값, 증가량, 배수 (이전이 0이면 배수 대신 "새로 등장")
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";

import { toMultipleDirection, toMultipleText, type MultipleDirection } from "./areaDisplay.ts";

type AreaGrowthInput = Pick<TrendArea, "recentVideoCount" | "previousVideoCount" | "multiple">;

// 이전 4주가 0인 지역의 배수 자리 문구 (0으로 나눈 배수는 쓰지 않음)
export const NEWLY_APPEARED_LABEL = "새로 등장";

/** 증가량 > "+17" / "-3" / "0" */
export function toDeltaText(area: AreaGrowthInput): string {
  const delta = area.recentVideoCount - area.previousVideoCount;
  return delta > 0 ? `+${delta}` : String(delta);
}

/** 이전 4주 > 최근 4주 > "이전 4주 0 → 최근 4주 17 (+17)" */
export function toPeriodChangeText(area: AreaGrowthInput): string {
  return `이전 4주 ${area.previousVideoCount} → 최근 4주 ${area.recentVideoCount} (${toDeltaText(area)})`;
}

/** 배수 자리 문구: 이전이 있으면 "×2.5", 이전이 0이면 "새로 등장"(최근도 0이면 "-") */
export function toMultipleLabel(area: AreaGrowthInput): string {
  if (area.previousVideoCount > 0) return `×${area.multiple.toFixed(1)}`;
  return area.recentVideoCount > 0 ? NEWLY_APPEARED_LABEL : "-";
}

/** 이전 기간이 0이면 서버의 비교용 분모 1을 실제 배수로 표시하지 않는다. */
export function toAreaChange(
  area: AreaGrowthInput,
): { label: string; direction: MultipleDirection } {
  if (area.previousVideoCount === 0) {
    return area.recentVideoCount > 0
      ? { label: "신규", direction: "up" }
      : { label: "보합", direction: "flat" };
  }
  const direction = toMultipleDirection(area.recentVideoCount / area.previousVideoCount);
  return { label: direction === "flat" ? "보합" : toMultipleText(area.multiple), direction };
}

/** 한 줄 요약 > "×2.5 (+9)" / "새로 등장 (+17)" */
export function toGrowthText(area: AreaGrowthInput): string {
  const label = toMultipleLabel(area);
  return label === "-" ? label : `${label} (${toDeltaText(area)})`;
}
