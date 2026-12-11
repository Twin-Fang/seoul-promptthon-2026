import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 중국어 번체 */
export const stepDetailMessagesChineseTraditional: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `已讀取影片文字 ${characterCount.toLocaleString("zh-TW")} 字${hasThumbnail ? " · 含縮圖" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} 處地點：${placeNames.join("、")}${hiddenPlaceCount > 0 ? ` 等另外 ${hiddenPlaceCount} 處` : ""}`;
  },
  noPlaceFoundText: "找不到首爾的地點",
  ignoredInstructionText: "已忽略類似指令的文字",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} 個官方候選${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "語意 + 關鍵字搜尋",
    KEYWORD_ONLY: "僅關鍵字搜尋",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${placeCount} 處中符合 ${matchedCount} 處`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} 筆官方詳情`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "附近沒有人流資料" : `人流：實測 ${liveCount} 筆`,
  fallbackTextByKind: {
    SAVED_RESULT: "使用已儲存的結果",
    SECONDARY_MODEL: "由備用模型回答",
    RULE_BASED_JUDGE: "改以規則判定，未使用 AI",
    KEYWORD_ONLY_RETRIEVAL: "僅使用關鍵字搜尋",
  },
  timeLimitedText: "已依時間限制縮短處理",
};
