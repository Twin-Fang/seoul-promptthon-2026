import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesKorean: WaitingMessages = {
  title: "AI가 장소를 찾고 있어요",
  sceneStepLabel: "AI가 영상 장면을 살펴보고 있어요",
  checklistLabel: "장소 찾기 진행 단계",
  viewVideoLabel: "영상 보기",
  longWaitNotice: "열심히 찾고 있어요, 조금만 기다려 주세요",
  formatFoundPlaceCount: (placeCount) => `${placeCount}곳`,
  cardKindLabels: {
    EVENT: "지금 서울에서",
    ATTRACTION: "가볼 만한 곳",
  },
  yearRoundText: "상시",
  formatCardDotLabel: (cardNumber) => `${cardNumber}번째 이야기 보기`,
};
