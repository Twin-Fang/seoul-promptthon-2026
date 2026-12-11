import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesChineseTraditional: WaitingMessages = {
  title: "AI 正在尋找地點",
  sceneStepLabel: "AI 正在查看影片場景",
  checklistLabel: "尋找地點的進度步驟",
  viewVideoLabel: "觀看影片",
  longWaitNotice: "正在努力尋找，請稍等片刻",
  formatFoundPlaceCount: (placeCount) => `${placeCount} 處`,
  cardKindLabels: {
    EVENT: "此刻的首爾",
    ATTRACTION: "值得一訪",
  },
  yearRoundText: "全年",
  formatCardDotLabel: (cardNumber) => `查看第 ${cardNumber} 則故事`,
};
