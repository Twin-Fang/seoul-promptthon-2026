import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 영어 */
export const stepDetailMessagesEnglish: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `${characterCount.toLocaleString("en-US")} characters of video text read${hasThumbnail ? " · thumbnail included" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} ${placeCount === 1 ? "place" : "places"}: ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` +${hiddenPlaceCount} more` : ""}`;
  },
  noPlaceFoundText: "No Seoul place found",
  ignoredInstructionText: "instruction-like text ignored",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} official ${candidateCount === 1 ? "candidate" : "candidates"}${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "meaning + keyword search",
    KEYWORD_ONLY: "keyword search only",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${matchedCount} of ${placeCount} matched`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} official ${officialDetailCount === 1 ? "detail" : "details"}`,
  formatCrowd: (liveCount, sampleCount) => {
    if (liveCount === 0 && sampleCount === 0) {
      return "no crowd data nearby";
    }
    const crowdParts = [
      ...(liveCount > 0 ? [`${liveCount} live`] : []),
      ...(sampleCount > 0
        ? [`${sampleCount} sample ${sampleCount === 1 ? "value" : "values"}`]
        : []),
    ];
    return `crowd: ${crowdParts.join(", ")}`;
  },
  fallbackTextByKind: {
    SAVED_RESULT: "saved result used",
    SECONDARY_MODEL: "answered by the backup model",
    RULE_BASED_JUDGE: "matched by rules instead of AI",
    KEYWORD_ONLY_RETRIEVAL: "keyword search only",
  },
  timeLimitedText: "shortened to fit the time limit",
};
