import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesSpanish: WaitingMessages = {
  title: "La IA está buscando lugares",
  sceneStepLabel: "La IA está revisando las escenas del vídeo",
  checklistLabel: "Pasos de la búsqueda de lugares",
  viewVideoLabel: "Ver vídeo",
  longWaitNotice: "Seguimos buscando con ganas, gracias por esperar",
  formatFoundPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 lugar" : `${placeCount} lugares`,
  cardKindLabels: {
    EVENT: "Ahora en Seúl",
    ATTRACTION: "Merece una visita",
  },
  yearRoundText: "Todo el año",
  formatCardDotLabel: (cardNumber) => `Ver la historia ${cardNumber}`,
};
