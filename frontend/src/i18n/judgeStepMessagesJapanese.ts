import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) => `${placeCount}か所`;

export const judgeStepMessagesJapanese: JudgeStepMessages = {
  videoPlaceTitle: "動画内の場所",
  findCandidatesTitle: "候補を探す",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "AI判定",
  aiJudgeDetail: "根拠を比較",
  chosenTitle: "選択",
  formatChosenCount: toPlaceCountText,
  noChosenText: "選択なし",
};
