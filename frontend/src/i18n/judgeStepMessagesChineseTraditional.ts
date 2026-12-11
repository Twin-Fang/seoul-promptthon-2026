import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) => `${placeCount} 處`;

export const judgeStepMessagesChineseTraditional: JudgeStepMessages = {
  videoPlaceTitle: "影片中的地點",
  findCandidatesTitle: "尋找候選",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "AI 判定",
  aiJudgeDetail: "比對依據",
  chosenTitle: "已選擇",
  formatChosenCount: toPlaceCountText,
  noChosenText: "未選擇",
};
