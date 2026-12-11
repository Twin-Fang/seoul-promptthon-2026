import type { StepDetailMessages } from "./StepDetailMessages";

// 프랑스어 구두점 앞 공백: 줄바꿈되지 않는 공백( )
/** 처리 단계 요약 문구: 프랑스어 */
export const stepDetailMessagesFrench: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `${characterCount.toLocaleString("fr-FR")} caractères de texte vidéo lus${hasThumbnail ? " · miniature incluse" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} ${placeCount <= 1 ? "lieu" : "lieux"} : ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` +${hiddenPlaceCount} autres` : ""}`;
  },
  noPlaceFoundText: "Aucun lieu de Séoul trouvé",
  ignoredInstructionText: "texte ressemblant à une consigne ignoré",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} ${candidateCount <= 1 ? "candidat officiel" : "candidats officiels"}${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "recherche sémantique + mots-clés",
    KEYWORD_ONLY: "recherche par mots-clés uniquement",
  },
  formatMatched: (matchedCount, placeCount) =>
    `${matchedCount} sur ${placeCount} associés`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} ${officialDetailCount <= 1 ? "détail officiel" : "détails officiels"}`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "aucune donnée d’affluence à proximité" : `affluence : ${liveCount} en direct`,
  fallbackTextByKind: {
    SAVED_RESULT: "résultat enregistré utilisé",
    SECONDARY_MODEL: "réponse du modèle de secours",
    RULE_BASED_JUDGE: "association par règles, sans IA",
    KEYWORD_ONLY_RETRIEVAL: "recherche par mots-clés uniquement",
  },
  timeLimitedText: "raccourci pour respecter le délai",
};
