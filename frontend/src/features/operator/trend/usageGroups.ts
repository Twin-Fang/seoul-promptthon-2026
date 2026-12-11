/**
 * 누가 쓰고 있나 계산: 이용자 통계 > 성별·연령대·나라 막대
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type { ProfileStatistics } from "@/api/seoulitProfileApiClient";

type UsageDimension = "gender" | "ageGroup" | "countryCode";

export interface UsageGroup {
  value: string;
  label: string;
  count: number;
  // 그 항목 합계 중 비중 (0~1)
  ratio: number;
}

/** 한 항목(성별 등)의 값들 > 많은 순 (연령대는 값 순서 유지), 이름은 toLabel 로 바꿈 */
export function toUsageGroups(
  statistics: ProfileStatistics,
  dimension: UsageDimension,
  toLabel: (value: string) => string,
  orderedValues?: readonly string[],
): UsageGroup[] {
  const groups = statistics.groups.filter((group) => group.dimension === dimension);
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  const sortedGroups =
    orderedValues === undefined
      ? [...groups].sort((first, second) => second.count - first.count)
      : orderedValues.flatMap((value) => groups.filter((group) => group.value === value));
  return sortedGroups.map((group) => ({
    value: group.value,
    label: toLabel(group.value),
    count: group.count,
    ratio: total === 0 ? 0 : group.count / total,
  }));
}
