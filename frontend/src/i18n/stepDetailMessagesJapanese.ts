import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 일본어 */
export const stepDetailMessagesJapanese: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `動画内のテキストを${characterCount.toLocaleString("ja-JP")}文字読み取り${hasThumbnail ? "・サムネイル含む" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount}か所：${placeNames.join("、")}${hiddenPlaceCount > 0 ? ` ほか${hiddenPlaceCount}か所` : ""}`;
  },
  noPlaceFoundText: "ソウルの場所が見つかりません",
  ignoredInstructionText: "命令のような文言は無視",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `公式候補${candidateCount}件${retrievalModeText === null ? "" : `・${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "意味＋キーワード検索",
    KEYWORD_ONLY: "キーワード検索のみ",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${placeCount}か所中${matchedCount}か所が一致`,
  formatOfficialDetails: (officialDetailCount) =>
    `公式の詳細${officialDetailCount}件`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "近くの混雑情報なし" : `混雑：実測${liveCount}件`,
  fallbackTextByKind: {
    SAVED_RESULT: "保存済みの結果を使用",
    SECONDARY_MODEL: "予備モデルが回答",
    RULE_BASED_JUDGE: "AIの代わりにルールで判定",
    KEYWORD_ONLY_RETRIEVAL: "キーワード検索のみ使用",
  },
  timeLimitedText: "制限時間に合わせて短縮して処理",
};
