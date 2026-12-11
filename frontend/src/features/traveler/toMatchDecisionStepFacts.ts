import type { MatchCandidate } from "@/api/seoulitApiTypes";

export interface MatchDecisionStepFacts {
  candidateCount: number;
  chosenCount: number;
  // 선택된 후보가 있는지 (없으면 마지막 단계를 "선택 없음"으로 표시)
  hasChosen: boolean;
}

/**
 * 판정 후보 목록 > 4단계 줄에 쓸 값 (후보 수, 선택 수)
 */
export function toMatchDecisionStepFacts(
  matchCandidates: MatchCandidate[],
): MatchDecisionStepFacts {
  const chosenCount = matchCandidates.filter(
    (candidate) => candidate.isChosen,
  ).length;
  return {
    candidateCount: matchCandidates.length,
    chosenCount,
    hasChosen: chosenCount > 0,
  };
}
