import type { SeoulCardType } from "@/api/seoulitSeoulCardApiTypes";
import type { WaitingStageKey } from "@/features/traveler/waitingStages";

/** 분석 대기 화면 문구: 제목, 단계, 찾은 곳, 서울 소식 카드 (언어별 1벌) */
export interface WaitingMessages {
  introText: string;
  // 서울 소식 카드를 보여주지 않을 때의 안내
  introTextWithoutCards: string;
  // 지금 진행 중인 단계의 제목 (모두 끝나면 done)
  headings: Record<WaitingStageKey | "done", string>;
  stageLabels: Record<WaitingStageKey, string>;
  // 진행 막대의 이름 (화면 읽기 프로그램용)
  progressLabel: string;
  foundTitle: string;
  // 영상 장면에서 새로 찾은 장소 칩의 표시
  fromSceneBadge: string;
  cardKindLabels: Record<SeoulCardType, string>;
  // 기간이 1년을 넘는 행사의 기간 문구
  yearRoundText: string;
  formatCardDotLabel: (cardNumber: number) => string;
}
