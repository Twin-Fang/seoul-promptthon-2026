import type { BadgeTone } from "@/design/components/Badge";

// 서울 도시데이터 혼잡 단계 4개 > 배지 색
const badgeToneByCongestionLevel: Record<string, BadgeTone> = {
  여유: "success",
  보통: "accent",
  "약간 붐빔": "warning",
  붐빔: "danger",
};

/** 혼잡 단계 원문 > 배지 색, 모르는 값은 중립 */
export function toCongestionBadgeTone(congestionLevel: string): BadgeTone {
  return badgeToneByCongestionLevel[congestionLevel] ?? "neutral";
}
