import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesEnglish: WaitingMessages = {
  title: "AI is finding places",
  sceneStepLabel: "AI is looking through the video scenes",
  checklistLabel: "Place search steps",
  viewVideoLabel: "Watch video",
  longWaitNotice: "Still searching hard, thanks for waiting",
  formatFoundPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 place" : `${placeCount} places`,
  cardKindLabels: {
    EVENT: "Happening in Seoul",
    ATTRACTION: "Worth a visit",
  },
  yearRoundText: "Year-round",
  formatCardDotLabel: (cardNumber) => `Show story ${cardNumber}`,
};
