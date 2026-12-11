/**
 * 뜨는 지역의 증가 표현: 이전 4주 > 최근 4주 값, 증가량, 배수 (이전이 0이면 "새로 등장", 최근이 적으면 "표본 적음")
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";

type AreaGrowthInput = Pick<TrendArea, "recentVideoCount" | "previousVideoCount" | "multiple">;

// 이전 4주가 0인 지역의 배수 자리 문구 (0으로 나눈 배수는 쓰지 않음)
export const NEWLY_APPEARED_LABEL = "새로 등장";

// 최근 4주가 이 수 미만이면 배수를 믿기 어려워 배수 대신 "표본 적음"
export const SMALL_SAMPLE_RECENT_VIDEO_COUNT = 3;
export const SMALL_SAMPLE_LABEL = "표본 적음";

/** 새로 등장: 이전 4주는 없고 최근 4주에 처음 나온 지역 (급상승과 다름) */
export function isNewlyAppeared(area: AreaGrowthInput): boolean {
  return area.previousVideoCount === 0 && area.recentVideoCount > 0;
}

/** 표본 적음: 최근 4주 영상이 1~2개라 배수가 의미 없는 지역 */
export function isSmallSample(area: AreaGrowthInput): boolean {
  return area.recentVideoCount > 0 && area.recentVideoCount < SMALL_SAMPLE_RECENT_VIDEO_COUNT;
}

/** 증가량 > "+17" / "-3" / "0" */
export function toDeltaText(area: AreaGrowthInput): string {
  const delta = area.recentVideoCount - area.previousVideoCount;
  return delta > 0 ? `+${delta}` : String(delta);
}

/** 이전 4주 > 최근 4주 > "이전 4주 0 → 최근 4주 17 (+17)" */
export function toPeriodChangeText(area: AreaGrowthInput): string {
  return `이전 4주 ${area.previousVideoCount} → 최근 4주 ${area.recentVideoCount} (${toDeltaText(area)})`;
}

/** 배수 자리 문구: 표본 적음 > "표본 적음", 이전이 0 > "새로 등장", 그 밖에 "×2.5" (둘 다 0이면 "-") */
export function toMultipleLabel(area: AreaGrowthInput): string {
  if (area.previousVideoCount === 0 && area.recentVideoCount === 0) return "-";
  if (isSmallSample(area)) return SMALL_SAMPLE_LABEL;
  return isNewlyAppeared(area) ? NEWLY_APPEARED_LABEL : `×${area.multiple.toFixed(1)}`;
}

/** 표본이 충분할 때만 배수를 표시하고 증감 방향은 실제 건수로 판단한다. */
export function toAreaChange(
  area: AreaGrowthInput,
): { label: string; direction: "up" | "down" | "flat" } {
  const delta = area.recentVideoCount - area.previousVideoCount;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  return {
    direction,
    label: direction === "flat" ? "보합" : toMultipleLabel(area),
  };
}

/** 한 줄 요약 > "×2.5 (+9)" / "새로 등장 (+17)" */
export function toGrowthText(area: AreaGrowthInput): string {
  const label = toMultipleLabel(area);
  return label === "-" ? label : `${label} (${toDeltaText(area)})`;
}
