import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 중국어 간체 */
export const stepDetailMessagesChineseSimplified: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `已读取视频文字 ${characterCount.toLocaleString("zh-CN")} 字${hasThumbnail ? " · 含缩略图" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} 处地点：${placeNames.join("、")}${hiddenPlaceCount > 0 ? ` 等另外 ${hiddenPlaceCount} 处` : ""}`;
  },
  noPlaceFoundText: "未找到首尔的地点",
  ignoredInstructionText: "已忽略类似指令的文字",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} 个官方候选${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "语义 + 关键词搜索",
    KEYWORD_ONLY: "仅关键词搜索",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${placeCount} 处中匹配 ${matchedCount} 处`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} 条官方详情`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "附近无人流数据" : `人流：实测 ${liveCount} 条`,
  fallbackTextByKind: {
    SAVED_RESULT: "使用已保存的结果",
    SECONDARY_MODEL: "由备用模型作答",
    RULE_BASED_JUDGE: "改用规则判定，未用 AI",
    KEYWORD_ONLY_RETRIEVAL: "仅使用关键词搜索",
  },
  timeLimitedText: "已按时间限制缩短处理",
};
