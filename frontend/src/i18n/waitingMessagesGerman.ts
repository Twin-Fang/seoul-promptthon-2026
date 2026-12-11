import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesGerman: WaitingMessages = {
  title: "Die KI sucht Orte",
  sceneStepLabel: "Die KI sieht sich die Videoszenen an",
  checklistLabel: "Schritte der Ortssuche",
  viewVideoLabel: "Video ansehen",
  longWaitNotice: "Wir suchen gerade eifrig, bitte noch einen Moment Geduld",
  formatFoundPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 Ort" : `${placeCount} Orte`,
  cardKindLabels: {
    EVENT: "Gerade in Seoul",
    ATTRACTION: "Sehenswert",
  },
  yearRoundText: "Ganzjährig",
  formatCardDotLabel: (cardNumber) => `Geschichte ${cardNumber} anzeigen`,
};
