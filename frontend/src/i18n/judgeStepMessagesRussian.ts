import { formatRussianCount } from "./russianPlural";
import type { JudgeStepMessages } from "./JudgeStepMessages";

const toPlaceCountText = (placeCount: number) =>
  formatRussianCount(placeCount, "место", "места", "мест");

export const judgeStepMessagesRussian: JudgeStepMessages = {
  videoPlaceTitle: "Место в видео",
  findCandidatesTitle: "Поиск кандидатов",
  formatCandidateCount: toPlaceCountText,
  aiJudgeTitle: "ИИ решает",
  aiJudgeDetail: "Сравнение доказательств",
  chosenTitle: "Выбрано",
  formatChosenCount: toPlaceCountText,
  noChosenText: "Ничего не выбрано",
};
