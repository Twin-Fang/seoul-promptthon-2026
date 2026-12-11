import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) =>
  `${placeCount} ${placeCount <= 1 ? "lieu" : "lieux"}`;

export const judgeStepMessagesFrench: JudgeStepMessages = {
  videoPlaceTitle: "Lieu dans la vidéo",
  findCandidatesTitle: "Recherche de candidats",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "Verdict de l’IA",
  aiJudgeDetail: "Comparaison des preuves",
  chosenTitle: "Choisi",
  formatChosenCount: toPlaceCountText,
  noChosenText: "Aucun choix",
};
