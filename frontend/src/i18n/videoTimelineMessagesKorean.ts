import type { VideoTimelineMessages } from "./VideoTimelineMessages";

export const videoTimelineMessagesKorean: VideoTimelineMessages = {
  sectionTitle: "영상 타임라인",
  pendingTitle: "영상 장면을 읽고 있어요",
  pendingHint: "1~3분쯤 걸려요",
  sceneStepLabel: "AI가 영상 장면을 살펴보고 있어요",
  elapsedLabel: "지난 시간",
  pendingStepLabels: ["영상 가져오기", "장면 나누기", "장면 읽기", "장소 확인"],
  failedTitle: "영상 타임라인을 만들지 못했어요",
  foundInVideoBadge: "영상에서 새로 찾음",
  videoEvidenceSourceText: "영상 장면",
  seoulFactsTitle: "서울 이모저모",
  seoulFacts: [
    "서울은 1394년 조선의 수도가 됐어요.",
    "경복궁은 1395년에 지어진 조선의 첫 번째 궁궐이에요.",
    "창덕궁은 1997년 유네스코 세계유산에 올랐어요.",
    "종묘는 1995년 유네스코 세계유산에 올랐어요.",
    "한양도성은 북악산, 낙산, 남산, 인왕산을 이어 약 18.6km예요.",
    "서울 지하철 1호선은 1974년에 개통했어요.",
    "청계천은 2005년 복원 공사를 마치고 다시 열렸어요.",
    "북촌 한옥마을은 경복궁과 창덕궁 사이에 있어요.",
  ],
  formatSeoulFactButton: (factNumber) => `${factNumber}번째 이야기 보기`,
};
