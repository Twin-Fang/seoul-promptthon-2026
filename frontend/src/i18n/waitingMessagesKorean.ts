import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesKorean: WaitingMessages = {
  introText: "보통 1분 안에 끝나요. 기다리는 동안 서울 이야기를 보여드릴게요.",
  introTextWithoutCards: "보통 1분 안에 끝나요.",
  headings: {
    reading: "영상을 살펴보고 있어요",
    checking: "서울 공식 정보로 확인하고 있어요",
    scenes: "장면에 숨은 곳을 찾고 있어요",
    done: "다 찾았어요!",
  },
  stageLabels: {
    reading: "영상 살펴보기",
    checking: "장소 확인하기",
    scenes: "숨은 장소 찾기",
  },
  progressLabel: "장소 찾기 진행",
  foundTitle: "지금까지 찾은 곳",
  fromSceneBadge: "장면에서 발견",
  cardKindLabels: {
    EVENT: "지금 서울에서",
    ATTRACTION: "가볼 만한 곳",
  },
  yearRoundText: "상시",
  formatCardDotLabel: (cardNumber) => `${cardNumber}번째 이야기 보기`,
};
