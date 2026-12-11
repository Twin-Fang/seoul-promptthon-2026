// 판정 과정 4단계 줄 문구 (영상 속 장소 > 후보 찾기 > AI 판정 > 선택)
export interface JudgeStepMessages {
  videoPlaceTitle: string;
  findCandidatesTitle: string;
  formatCandidateCount: (candidateCount: number) => string;
  aiJudgeTitle: string;
  aiJudgeDetail: string;
  chosenTitle: string;
  formatChosenCount: (chosenCount: number) => string;
  noChosenText: string;
}
