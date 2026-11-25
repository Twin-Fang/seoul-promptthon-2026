import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 한국어 */
export const stepDetailMessagesKorean: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `영상 글 ${characterCount.toLocaleString("en-US")}자 읽음${hasThumbnail ? " · 썸네일 포함" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `장소 ${placeCount}곳: ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` 외 ${hiddenPlaceCount}곳` : ""}`;
  },
  noPlaceFoundText: "서울 장소를 찾지 못함",
  ignoredInstructionText: "명령처럼 보이는 문구 무시",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `공식 후보 ${candidateCount}건${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "의미 + 키워드 검색",
    KEYWORD_ONLY: "키워드 검색만",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${placeCount}곳 중 ${matchedCount}곳 일치`,
  formatOfficialDetails: (officialDetailCount) =>
    `공식 상세 ${officialDetailCount}건`,
  formatCrowd: (liveCount, sampleCount) => {
    if (liveCount === 0 && sampleCount === 0) {
      return "가까운 혼잡 정보 없음";
    }
    const crowdParts = [
      ...(liveCount > 0 ? [`실측 ${liveCount}건`] : []),
      ...(sampleCount > 0 ? [`예시 값 ${sampleCount}건`] : []),
    ];
    return `혼잡: ${crowdParts.join(", ")}`;
  },
  fallbackTextByKind: {
    SAVED_RESULT: "저장된 결과 사용",
    SECONDARY_MODEL: "예비 모델이 답함",
    RULE_BASED_JUDGE: "AI 대신 규칙으로 판정",
    KEYWORD_ONLY_RETRIEVAL: "키워드 검색만 사용",
  },
  timeLimitedText: "시간 한도에 맞춰 줄여서 처리",
};
