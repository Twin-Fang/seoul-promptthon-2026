import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 독일어 */
export const stepDetailMessagesGerman: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `${characterCount.toLocaleString("de-DE")} Zeichen Videotext gelesen${hasThumbnail ? " · Vorschaubild inklusive" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} ${placeCount === 1 ? "Ort" : "Orte"}: ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` +${hiddenPlaceCount} weitere` : ""}`;
  },
  noPlaceFoundText: "Kein Ort in Seoul gefunden",
  ignoredInstructionText: "anweisungsähnlicher Text ignoriert",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} ${candidateCount === 1 ? "offizieller Kandidat" : "offizielle Kandidaten"}${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "semantische + Stichwortsuche",
    KEYWORD_ONLY: "nur Stichwortsuche",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${matchedCount} von ${placeCount} zugeordnet`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} ${officialDetailCount === 1 ? "offizielle Angabe" : "offizielle Angaben"}`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "keine Besucherdaten in der Nähe" : `Andrang: ${liveCount} live`,
  fallbackTextByKind: {
    SAVED_RESULT: "gespeichertes Ergebnis verwendet",
    SECONDARY_MODEL: "vom Ersatzmodell beantwortet",
    RULE_BASED_JUDGE: "per Regeln statt KI zugeordnet",
    KEYWORD_ONLY_RETRIEVAL: "nur Stichwortsuche",
  },
  timeLimitedText: "für das Zeitlimit gekürzt",
};
