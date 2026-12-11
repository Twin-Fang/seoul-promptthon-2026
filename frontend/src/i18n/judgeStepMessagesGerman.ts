import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) =>
  `${placeCount} ${placeCount === 1 ? "Ort" : "Orte"}`;

export const judgeStepMessagesGerman: JudgeStepMessages = {
  videoPlaceTitle: "Ort im Video",
  findCandidatesTitle: "Kandidaten finden",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "KI entscheidet",
  aiJudgeDetail: "Belege vergleichen",
  chosenTitle: "Ausgewählt",
  formatChosenCount: toPlaceCountText,
  noChosenText: "Keine Auswahl",
};
