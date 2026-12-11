import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesChineseSimplified: WaitingMessages = {
  title: "AI 正在查找地点",
  sceneStepLabel: "AI 正在查看视频场景",
  checklistLabel: "查找地点的进度步骤",
  viewVideoLabel: "观看视频",
  longWaitNotice: "正在努力查找，请稍等片刻",
  formatFoundPlaceCount: (placeCount) => `${placeCount} 处`,
  cardKindLabels: {
    EVENT: "首尔此刻",
    ATTRACTION: "值得一去",
  },
  yearRoundText: "全年",
  formatCardDotLabel: (cardNumber) => `查看第 ${cardNumber} 个故事`,
};
