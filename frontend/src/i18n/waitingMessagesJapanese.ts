import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesJapanese: WaitingMessages = {
  title: "AIが場所を探しています",
  sceneStepLabel: "AIが動画のシーンを確認しています",
  checklistLabel: "場所探しの進行ステップ",
  viewVideoLabel: "動画を見る",
  longWaitNotice: "一生懸命探しています。もう少しお待ちください",
  formatFoundPlaceCount: (placeCount) => `${placeCount}か所`,
  cardKindLabels: {
    EVENT: "いまのソウル",
    ATTRACTION: "おすすめスポット",
  },
  yearRoundText: "通年",
  formatCardDotLabel: (cardNumber) => `${cardNumber}番目のストーリーを表示`,
};
