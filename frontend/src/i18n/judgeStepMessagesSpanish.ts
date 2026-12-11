import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) =>
  `${placeCount} ${placeCount === 1 ? "lugar" : "lugares"}`;

export const judgeStepMessagesSpanish: JudgeStepMessages = {
  videoPlaceTitle: "Lugar del vídeo",
  findCandidatesTitle: "Buscar candidatos",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "La IA decide",
  aiJudgeDetail: "Comparar pruebas",
  chosenTitle: "Elegido",
  formatChosenCount: toPlaceCountText,
  noChosenText: "Ninguno elegido",
};
