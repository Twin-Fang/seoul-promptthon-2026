import { formatRussianCount } from "./russianPlural";
import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesRussian: WaitingMessages = {
  title: "ИИ ищет места",
  sceneStepLabel: "ИИ просматривает сцены видео",
  checklistLabel: "Шаги поиска мест",
  viewVideoLabel: "Смотреть видео",
  longWaitNotice: "Ищем изо всех сил, подождите ещё немного",
  formatFoundPlaceCount: (placeCount) =>
    formatRussianCount(placeCount, "место", "места", "мест"),
  cardKindLabels: {
    EVENT: "Сейчас в Сеуле",
    ATTRACTION: "Стоит посетить",
  },
  yearRoundText: "Круглый год",
  formatCardDotLabel: (cardNumber) => `Показать историю ${cardNumber}`,
};
