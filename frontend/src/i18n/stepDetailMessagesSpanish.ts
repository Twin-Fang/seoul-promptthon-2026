import type { StepDetailMessages } from "./StepDetailMessages";

/** 처리 단계 요약 문구: 스페인어 */
export const stepDetailMessagesSpanish: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `${characterCount.toLocaleString("es-ES")} caracteres de texto del vídeo leídos${hasThumbnail ? " · miniatura incluida" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${placeCount} ${placeCount === 1 ? "lugar" : "lugares"}: ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` +${hiddenPlaceCount} más` : ""}`;
  },
  noPlaceFoundText: "No se encontró ningún lugar de Seúl",
  ignoredInstructionText: "texto con aspecto de instrucción ignorado",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${candidateCount} ${candidateCount === 1 ? "candidato oficial" : "candidatos oficiales"}${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "búsqueda semántica + por palabras clave",
    KEYWORD_ONLY: "solo búsqueda por palabras clave",
  },
  formatMatched: (matchedCount, placeCount) =>
    `coincidencias: ${matchedCount} de ${placeCount}`,
  formatOfficialDetails: (officialDetailCount) =>
    `${officialDetailCount} ${officialDetailCount === 1 ? "detalle oficial" : "detalles oficiales"}`,
  formatCrowd: (liveCount) =>
    liveCount === 0 ? "sin datos de afluencia cercanos" : `afluencia: ${liveCount} en tiempo real`,
  fallbackTextByKind: {
    SAVED_RESULT: "se usó el resultado guardado",
    SECONDARY_MODEL: "respondió el modelo de respaldo",
    RULE_BASED_JUDGE: "emparejado por reglas en lugar de IA",
    KEYWORD_ONLY_RETRIEVAL: "solo búsqueda por palabras clave",
  },
  timeLimitedText: "acortado para ajustarse al límite de tiempo",
};
