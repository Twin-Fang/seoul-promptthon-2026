import type { SeoulCardType } from "@/api/seoulitSeoulCardApiTypes";

/** 분석 대기 화면 문구: 제목, 체크리스트 이름, 영상 링크, 서울 소식 카드 (언어별 1벌) */
export interface WaitingMessages {
  title: string;
  // 체크리스트 마지막 줄 (S1~S6 이름은 TravelerMessages.pipelineStepLabelByStepId)
  sceneStepLabel: string;
  checklistLabel: string;
  viewVideoLabel: string;
  // 대기가 길어질 때 체크리스트 아래 한 줄
  longWaitNotice: string;
  // 찾은 장소 수 (S2 줄 끝에 붙임)
  formatFoundPlaceCount: (placeCount: number) => string;
  cardKindLabels: Record<SeoulCardType, string>;
  // 기간이 1년을 넘는 행사의 기간 문구
  yearRoundText: string;
  formatCardDotLabel: (cardNumber: number) => string;
}
