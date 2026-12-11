import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) =>
  `${placeCount} ${placeCount === 1 ? "place" : "places"}`;

export const judgeStepMessagesEnglish: JudgeStepMessages = {
  videoPlaceTitle: "Place in video",
  findCandidatesTitle: "Find candidates",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "AI judges",
  aiJudgeDetail: "Compare evidence",
  chosenTitle: "Chosen",
  formatChosenCount: toPlaceCountText,
  noChosenText: "None chosen",
};
