import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) => `${placeCount} 处`;

export const judgeStepMessagesChineseSimplified: JudgeStepMessages = {
  videoPlaceTitle: "视频中的地点",
  findCandidatesTitle: "查找候选",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "AI 判定",
  aiJudgeDetail: "对比依据",
  chosenTitle: "已选择",
  formatChosenCount: toPlaceCountText,
  noChosenText: "未选择",
};
