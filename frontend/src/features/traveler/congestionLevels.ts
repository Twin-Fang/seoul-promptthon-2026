import type { BadgeTone } from "@/design/components/Badge";

// 서울 도시데이터 혼잡 단계 4개 > 배지 색(초록 > 잉크 선 > 주홍 선 > 주홍 면), 막대 높이 단계(1~4)
const congestionDisplayByLevel: Record<
  string,
  { badgeTone: BadgeTone; barLevel: number }
> = {
  여유: { badgeTone: "verified", barLevel: 1 },
  보통: { badgeTone: "ink", barLevel: 2 },
  "약간 붐빔": { badgeTone: "alert", barLevel: 3 },
  붐빔: { badgeTone: "alertSolid", barLevel: 4 },
};

export const MAXIMUM_CONGESTION_BAR_LEVEL = 4;

/** 혼잡 단계 원문 > 배지 색, 모르는 값은 중립 */
export function toCongestionBadgeTone(congestionLevel: string): BadgeTone {
  return congestionDisplayByLevel[congestionLevel]?.badgeTone ?? "neutral";
}

/** 혼잡 단계 원문 > 막대 높이 단계(1~4), 모르는 값은 1 */
export function toCongestionBarLevel(congestionLevel: string): number {
  return congestionDisplayByLevel[congestionLevel]?.barLevel ?? 1;
}

// 큰 글자 값의 혼잡 단계 색 (여유 청록 > 붐빔 분홍, 시안 137:6725)
const CONGESTION_TEXT_CLASS_BY_BAR_LEVEL = ["text-tag-teal", "text-text", "text-caution", "text-brand"];

export function toCongestionTextClassName(congestionLevel: string): string {
  return CONGESTION_TEXT_CLASS_BY_BAR_LEVEL[toCongestionBarLevel(congestionLevel) - 1];
}
