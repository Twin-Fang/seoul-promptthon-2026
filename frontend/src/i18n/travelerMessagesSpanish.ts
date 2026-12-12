import { judgeStepMessagesSpanish } from "./judgeStepMessagesSpanish";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesSpanish } from "./landingMessagesSpanish";
import { stepDetailMessagesSpanish } from "./stepDetailMessagesSpanish";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesSpanish } from "./videoTimelineMessagesSpanish";
import { waitingMessagesSpanish } from "./waitingMessagesSpanish";

/** 여행자 화면 문구: 스페인어 */
export const travelerMessagesSpanish: TravelerMessages = {
  uiLanguage: "es",
  landing: landingMessagesSpanish,
  videoTimeline: videoTimelineMessagesSpanish,
  waiting: waitingMessagesSpanish,

  travelerScreenLinkLabel: "Buscar lugares",
  themeToggleLabel: "Cambiar entre modo claro y oscuro",

  urlInputLabel: "Enlace de YouTube",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "¿Un Reel de Instagram? Pega su descripción",
  captionPlaceholder:
    "¿Un Reel de Instagram? Pega aquí su descripción o texto. Se lee una sola vez y no se guarda.",
  eitherInputHint: "Basta con un enlace o con una descripción.",
  compactInputPlaceholder: "Introduce un enlace de Shorts o la descripción de un lugar",
  compactInputShortPlaceholder: "Enlace o lugar",
  compactAnalyzeButton: "Analizar",
  findButton: "Buscar lugares",
  emptyInputMessage: "Primero pega un enlace de YouTube o una descripción.",
  invalidLinkMessage:
    "Eso no parece un enlace de YouTube. Revisa el enlace o bórralo y pega una descripción.",
  examplesLabel: "Por ejemplo:",
  exampleNormalLabel: "Descripción de una excursión de un día por Seúl",
  exampleInjectionLabel: "Descripción con una instrucción oculta",
  exampleLinkLabel: "Enlace de YouTube Shorts",
  captionToggleLabel: "Añadir o editar una descripción",

  formatStepResultCount: (resultCount) =>
    resultCount === 1 ? "1 resultado" : `${resultCount} resultados`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `${inputTokenText} tokens de entrada / ${outputTokenText} de salida`,
  stepFailedText: "falló",
  stepSkippedText: "omitido",
  stepDetail: stepDetailMessagesSpanish,
  pipelineStepLabelByStepId: {
    S1: "Recopilando lo que dice el vídeo",
    S2: "La IA está buscando lugares de Seúl",
    S3: "Comprobando la información oficial de Visit Seoul",
    S4: "Verificando que los lugares coincidan",
    S5: "Obteniendo información oficial de turismo de Seúl",
    S6: "Consultando los datos abiertos de Seúl",
  },

  newSearchButton: "Nueva búsqueda",
  placesSectionTitle: "Lugares de este vídeo",
  savedResultBadge: "Resultado guardado",
  restoredFromSessionNotice:
    "Se muestra tu último resultado en esta pestaña del navegador.",
  formatPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 lugar encontrado" : `${placeCount} lugares encontrados`,
  formatElapsed: (elapsedText) => `Listo en ${elapsedText}`,
  pastedCaptionTitle: "Descripción pegada",
  untitledVideoTitle: "Vídeo sin título",
  metadataHint:
    "Solo se pudo leer el título de este vídeo. Pega también la descripción para obtener mejores resultados.",
  noPlaceTitle: "No se encontraron lugares de Seúl",
  noPlaceDescription:
    "Este texto no menciona ningún lugar de Seúl. Prueba a pegar la descripción completa.",

  formatResultLanguageNotice: (resultLanguageName) =>
    `Estos resultados se encontraron en ${resultLanguageName}, así que los nombres y direcciones siguen en ${resultLanguageName}.`,
  searchAgainInThisLanguageButton: "Buscar de nuevo en español",

  suspiciousInstructionBadge: "Instrucción ignorada",
  suspiciousInstructionBody:
    "Se encontró en el texto de este vídeo un fragmento con forma de instrucción y se ignoró. El modelo que lee el texto del vídeo no tiene acceso a herramientas.",

  suspiciousInstructionSignalModel: "(detectado por la IA)",
  suspiciousInstructionSignalPattern: "(detectado por la revisión de palabras clave)",
  suspiciousInstructionSignalBoth: "(detectado por la IA y por la revisión de palabras clave)",

  insightThemesLabel: "Temas",
  insightHashtagsLabel: "Hashtags",
  insightFoodsLabel: "Comida mencionada",
  insightTipsLabel: "Consejos del vídeo",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} en ${placeName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${placeCount === 1 ? "1 lugar encontrado" : `${placeCount} lugares encontrados`} en ${elapsedText}`,
      `${verifiedPlaceCount} verificados con datos oficiales`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} aún sin datos oficiales`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ Datos oficiales",
  stampMissingText: "sin datos",
  stampSampleText: "ejemplo",
  stampFallbackTopLabel: "Seúl",

  verifiedBadge: "Datos turísticos oficiales",
  unverifiedBadge: "Sin verificar",
  unverifiedBody: "No encontramos información oficial de este lugar.",
  locatedStampText: "✓ Ubicado",
  locatedBadgeText: {
    publicData: "Datos de licencias de restaurantes y cafés",
    mapData: "Encontrado en Kakao Map",
  },
  locatedBody:
    "No figura en los datos turísticos, pero su ubicación está confirmada. Este dato no se guarda, así que no aparece en los resultados compartidos.",
  phoneLabel: "Teléfono",
  nearbyButton: "Ver alrededores",
  nearbyLoadingText: "Buscando por la zona",
  nearbyErrorText: "No se pudo cargar la información de los alrededores.",
  nearbyEmptyText: "No se encontró nada cerca.",
  nearbyFacilitiesTitle: "Transporte y servicios",
  nearbyRestaurantsTitle: "Restaurantes cercanos",
  nearbyEventsTitle: "Eventos y actividades cercanos",
  nearbyFacilityTypeText: {
    subway: "Metro",
    bus: "Autobús",
    bike: "Bicicleta pública",
    toilet: "Baño público",
    touristInformation: "Oficina de turismo",
  },
  formatWalkMinutes: (minutes) => `${minutes} min a pie`,
  foundationInfoTitle: "Información oficial de la Organización de Turismo de Seúl",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "Ver la página oficial",
  foundationInfoLoadingText: "Consultando la información oficial",
  closedDaysLabel: "Días de cierre",
  usageFeeLabel: "Tarifas",
  homepageLabel: "Sitio web",
  addressLabel: "Dirección",
  operatingHoursLabel: "Horario",
  subwayLabel: "Metro",
  notProvidedText: "No figura en los datos oficiales",
  evidenceLabel: "Evidencia",
  evidenceSourceText: {
    TEXT: "del texto del vídeo",
    THUMBNAIL: "del texto de la miniatura",
  },
  openInMapsLabel: "Abrir en mapas",

  matchDecisionTitle: "Cómo decidió la IA",
  retrievalModeText: {
    HYBRID: "Búsqueda semántica + por palabras clave",
    KEYWORD_ONLY: "Solo búsqueda por palabras clave",
  },
  candidateSourceText: {
    VECTOR: "Semántica",
    KEYWORD: "Palabras clave",
    BOTH: "Semántica + palabras clave",
  },
  candidateChosenBadge: "Elegido",
  judgeSteps: judgeStepMessagesSpanish,
  similarityLabel: "Similitud",
  noSimilarityText: "coincidencia por palabras clave",
  noCandidateChosenText:
    "Ninguno de estos candidatos se consideró el mismo lugar.",

  modelOutputButton: "Ver el JSON devuelto por el modelo",
  modelOutputTitle: "Lo que devolvió el modelo",
  modelOutputDescription:
    "La salida estructurada y validada de los dos pasos de IA. Todo lo demás en esta página proviene de datos oficiales obtenidos por código.",
  extractionOutputLabel: "Paso 2 · Extracción de lugares",
  matchJudgementOutputLabel: "Paso 4 · Valoración de coincidencias",
  copyLabel: "Copiar",
  copiedLabel: "Copiado",
  closeLabel: "Cerrar",

  shareButton: "Compartir",
  shareQrButton: "Código QR",
  shareModalTitle: "Compartir este resultado",
  shareModalDescription:
    "Cualquiera con el enlace verá estas tarjetas de lugares. Las descripciones pegadas no se guardan.",
  copyLinkLabel: "Copiar enlace",
  linkCopiedLabel: "Enlace copiado",
  qrCodeLabel: "Código QR de este resultado",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "Lugares de Seúl de un vídeo corto"
      : `${placeNames.slice(0, 3).join(", ")} · Lugares de Seúl de un vídeo corto`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "Resultado compartido"
      : `Resultado compartido · guardado ${savedAtText} KST`,
  tryYourOwnVideoButton: "Prueba con tu propio vídeo",
  sharedResultLoadingText: "Cargando el resultado compartido",
  sharedResultMissingTitle: "Este resultado compartido no está disponible",
  sharedResultMissingDescription:
    "Puede que el enlace tenga un error o que el resultado haya caducado.",
  confidenceLabel: "Confianza",
  confidenceLevelText: { high: "alta", mid: "media", low: "baja" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "es"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "es"),
  availableLanguagesLabel: "Página oficial disponible en",
  missingLanguagesLabel: "Aún no disponible en",
  formatSourceFetchedAt: (dateTimeText) =>
    `Datos oficiales a ${dateTimeText} KST`,

  realtimeNowLabel: "Ahora mismo",
  formatNearArea: (areaName, distanceText) =>
    `Medido en ${areaName}, a ${distanceText}`,
  formatMeasuredAt: (clockTimeText) => `a ${clockTimeText} KST`,
  forecastLabel: "Próximas horas",
  noLiveDataTitle: "Sin datos de afluencia en directo",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "Los datos en directo solo se asocian a lugares verificados.",
    OUT_OF_COVERAGE:
      "No hay ninguna zona de monitorización en tiempo real de Seúl a menos de 1 km de este lugar.",
    KEY_NOT_CONFIGURED: "Los datos de afluencia en directo aún no están conectados.",
    FETCH_FAILED: "El servicio de datos urbanos en tiempo real de Seúl no respondió.",
  },
  congestionLevelText: {
    여유: "Tranquilo",
    보통: "Moderado",
    "약간 붐빔": "Algo concurrido",
    붐빔: "Muy concurrido",
  },

  pipelineTitle: "Proceso en directo",
  pipelineDescription:
    "Medido en el servidor para esta solicitud. La IA solo lee texto; cada búsqueda y cada llamada a una API las hace el código.",
  formatTotalElapsed: (elapsedText) => `Total ${elapsedText}`,

  routeSectionTitle: "Ruta",
  openRouteInGoogleMapsLabel: "Abrir la ruta en Google Maps",
  mapUnavailableText:
    "No se pudo cargar el mapa. Las paradas de abajo siguen en orden.",
  routeDescription:
    "Lugares verificados ordenados por la parada siguiente más cercana, con una hora de visita para cada parada, en orden, con al menos una hora de diferencia, elegida entre las próximas horas más tranquilas.",
  routeDescriptionWithoutLiveData:
    "Lugares verificados ordenados por la parada siguiente más cercana. Las horas de visita sugeridas requieren datos de afluencia en directo, que aún no están conectados.",
  routeDescriptionWithoutForecast:
    "Lugares verificados ordenados por la parada siguiente más cercana. No hay previsión de afluencia para estos lugares, así que no se sugiere hora de visita.",
  makeRouteButton: "Crear una ruta",
  routeNeedsTwoPlaces: "Una ruta necesita al menos 2 lugares verificados.",
  formatRouteTotalDistance: (distanceText) => `${distanceText} en total`,
  routeStartLabel: "Inicio",
  formatDistanceFromPrevious: (distanceText) =>
    `${distanceText} desde la parada anterior`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `Visita sugerida ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `Visita sugerida al día siguiente ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "Sin hora de visita sugerida",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "Basado solo en la previsión de afluencia. Consulta el horario de cada lugar.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "Basado solo en valores de afluencia de ejemplo, no en mediciones en directo. Consulta el horario de cada lugar.",
  },
  mapLabel: "Mapa de lugares",

  notFoundTitle: "Esta página no existe",
  notFoundDescription:
    "Puede que la dirección tenga un error o que la página se haya movido.",
  notFoundHomeButton: "Volver a Buscar lugares",

  errorTitle: "No pudimos completar esta solicitud",
  retryLabel: "Reintentar",
  errorTextByCode: {
    INVALID_INPUT:
      "No se pudo usar esa entrada. Revisa el enlace o pega una descripción.",
    ANALYSIS_LIMIT_REACHED: "Se alcanzó el límite de análisis de vídeos nuevos. Inténtalo de nuevo más tarde.",
    RATE_LIMITED: "Demasiadas solicitudes. Inténtalo de nuevo en un minuto.",
    LLM_NOT_CONFIGURED:
      "El motor de análisis no está disponible ahora mismo. Inténtalo de nuevo más tarde.",
    LLM_FAILED: "El modelo de análisis no pudo responder. Inténtalo de nuevo.",
    NOT_FOUND: "Ese análisis ya no existe. Vuelve a ejecutarlo.",
    INTERNAL_ERROR: "El servidor encontró un error inesperado.",
    NETWORK_ERROR: "No se pudo conectar con el servidor. Revisa tu conexión.",
    UNEXPECTED_RESPONSE:
      "El servicio no respondió como se esperaba. Inténtalo de nuevo en un momento.",
  },
  unknownErrorText: "Ocurrió algo inesperado.",

  footerText:
    "Datos oficiales de lugares: Organización de Turismo de Seúl (datos de Visit Seoul y su MCP), Organización de Turismo de Corea y datos abiertos de Seúl. Afluencia en directo: Datos Urbanos en Tiempo Real de Seúl.",
  footerTagline: "Convertimos el Seúl que ves en los vídeos en lugares reales.",
  footerServiceHeading: "Servicio",
  footerHomeLabel: "Inicio",
  footerPrivacyLabel: "Política de privacidad",
  footerSourcesHeading: "Fuentes de datos",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "Organización de Turismo de Corea",
  footerSourceSeoulOpenData: "Plaza de Datos Abiertos de Seúl",
};
