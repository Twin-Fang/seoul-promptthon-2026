import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesFrench: WaitingMessages = {
  title: "L’IA cherche des lieux",
  sceneStepLabel: "L’IA examine les scènes de la vidéo",
  checklistLabel: "Étapes de la recherche de lieux",
  viewVideoLabel: "Voir la vidéo",
  longWaitNotice: "On cherche activement, merci de patienter",
  formatFoundPlaceCount: (placeCount) =>
    placeCount <= 1 ? `${placeCount} lieu` : `${placeCount} lieux`,
  cardKindLabels: {
    EVENT: "En ce moment à Séoul",
    ATTRACTION: "À voir",
  },
  yearRoundText: "Toute l’année",
  formatCardDotLabel: (cardNumber) => `Afficher l’histoire ${cardNumber}`,
};
