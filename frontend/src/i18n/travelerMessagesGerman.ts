import { judgeStepMessagesGerman } from "./judgeStepMessagesGerman";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesGerman } from "./landingMessagesGerman";
import { stepDetailMessagesGerman } from "./stepDetailMessagesGerman";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesGerman } from "./videoTimelineMessagesGerman";
import { waitingMessagesGerman } from "./waitingMessagesGerman";

/** 여행자 화면 문구: 독일어 */
export const travelerMessagesGerman: TravelerMessages = {
  uiLanguage: "de",
  landing: landingMessagesGerman,
  videoTimeline: videoTimelineMessagesGerman,
  waiting: waitingMessagesGerman,

  travelerScreenLinkLabel: "Orte finden",
  themeToggleLabel: "Zwischen hellem und dunklem Modus wechseln",

  urlInputLabel: "YouTube-Link",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagram Reel? Füge die Beschreibung ein",
  captionPlaceholder:
    "Instagram Reel? Füge hier die Beschreibung oder den Text ein. Er wird nur einmal gelesen und nicht gespeichert.",
  eitherInputHint: "Ein Link oder eine Beschreibung allein genügt.",
  compactInputPlaceholder: "Shorts-Link oder Ortsbeschreibung eingeben",
  compactInputShortPlaceholder: "Link oder Ort",
  compactAnalyzeButton: "Analysieren",
  findButton: "Orte finden",
  emptyInputMessage: "Füge zuerst einen YouTube-Link oder eine Beschreibung ein.",
  invalidLinkMessage:
    "Das sieht nicht nach einem YouTube-Link aus. Prüfe den Link oder lösche ihn und füge eine Beschreibung ein.",
  examplesLabel: "Zum Beispiel:",
  exampleNormalLabel: "Beschreibung eines Seoul-Tagesausflugs",
  exampleInjectionLabel: "Beschreibung mit versteckter Anweisung",
  exampleLinkLabel: "YouTube-Shorts-Link",
  captionToggleLabel: "Beschreibung hinzufügen oder bearbeiten",

  formatStepResultCount: (resultCount) =>
    resultCount === 1 ? "1 Ergebnis" : `${resultCount} Ergebnisse`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `${inputTokenText} Tokens ein / ${outputTokenText} aus`,
  stepFailedText: "fehlgeschlagen",
  stepSkippedText: "übersprungen",
  stepDetail: stepDetailMessagesGerman,
  pipelineStepLabelByStepId: {
    S1: "Inhalte des Videos werden gesammelt",
    S2: "KI sucht Orte in Seoul",
    S3: "Offizielle Visit-Seoul-Informationen werden geprüft",
    S4: "Orte werden abgeglichen",
    S5: "Offizielle Tourismusinfos zu Seoul werden geholt",
    S6: "Offene Daten der Stadt Seoul werden geprüft",
  },

  newSearchButton: "Neue Suche",
  placesSectionTitle: "Orte in diesem Video",
  savedResultBadge: "Gespeichertes Ergebnis",
  restoredFromSessionNotice:
    "Dein letztes Ergebnis aus diesem Browser-Tab wird angezeigt.",
  formatPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 Ort gefunden" : `${placeCount} Orte gefunden`,
  formatElapsed: (elapsedText) => `Fertig in ${elapsedText}`,
  pastedCaptionTitle: "Eingefügte Beschreibung",
  untitledVideoTitle: "Video ohne Titel",
  metadataHint:
    "Es konnte nur der Titel dieses Videos gelesen werden. Füge auch die Beschreibung ein, um bessere Ergebnisse zu erhalten.",
  noPlaceTitle: "Keine Orte in Seoul gefunden",
  noPlaceDescription:
    "Dieser Text nennt keinen Ort in Seoul. Versuche, die vollständige Beschreibung einzufügen.",

  formatResultLanguageNotice: (resultLanguageName) =>
    `Diese Ergebnisse wurden auf ${resultLanguageName} gefunden, daher bleiben Ortsnamen und Adressen auf ${resultLanguageName}.`,
  searchAgainInThisLanguageButton: "Erneut auf Deutsch suchen",

  suspiciousInstructionBadge: "Anweisung ignoriert",
  suspiciousInstructionBody:
    "Im Text dieses Videos wurde ein anweisungsähnlicher Text gefunden und ignoriert. Das Modell, das den Videotext liest, hat keinen Zugriff auf Werkzeuge.",

  suspiciousInstructionSignalModel: "(von der KI bemerkt)",
  suspiciousInstructionSignalPattern: "(von der Stichwortprüfung erkannt)",
  suspiciousInstructionSignalBoth: "(von KI und Stichwortprüfung bemerkt)",

  insightThemesLabel: "Themen",
  insightHashtagsLabel: "Hashtags",
  insightFoodsLabel: "Erwähnte Speisen",
  insightTipsLabel: "Tipps aus dem Video",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} bei ${placeName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${placeCount === 1 ? "1 Ort" : `${placeCount} Orte`} in ${elapsedText} gefunden`,
      `${verifiedPlaceCount} mit offiziellen Daten bestätigt`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} noch nicht in den offiziellen Daten`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ Offizielle Daten",
  stampMissingText: "nicht in den Daten",
  stampSampleText: "Beispiel",
  stampFallbackTopLabel: "Seoul",

  verifiedBadge: "Offizielle Tourismusdaten",
  unverifiedBadge: "Nicht bestätigt",
  unverifiedBody: "Für diesen Ort haben wir keine offiziellen Informationen gefunden.",
  locatedStampText: "✓ Lokalisiert",
  locatedBadgeText: {
    publicData: "Lizenzdaten für Restaurants und Cafés",
    mapData: "Auf Kakao Map gefunden",
  },
  locatedBody:
    "Nicht in den Tourismusdaten enthalten, aber der Standort ist bestätigt. Diese Angabe wird nicht gespeichert und erscheint daher nicht in geteilten Ergebnissen.",
  phoneLabel: "Telefon",
  nearbyButton: "In der Nähe anzeigen",
  nearbyLoadingText: "Umgebung wird erkundet",
  nearbyErrorText: "Informationen zur Umgebung konnten nicht geladen werden.",
  nearbyEmptyText: "In der Nähe wurde nichts gefunden.",
  nearbyFacilitiesTitle: "Verkehr & Einrichtungen",
  nearbyRestaurantsTitle: "Restaurants in der Nähe",
  nearbyEventsTitle: "Veranstaltungen & Programme in der Nähe",
  nearbyFacilityTypeText: {
    subway: "U-Bahn",
    bus: "Bus",
    bike: "Leihfahrrad",
    toilet: "Toilette",
    touristInformation: "Touristeninformation",
  },
  formatWalkMinutes: (minutes) => `${minutes} Min. zu Fuß`,
  foundationInfoTitle: "Offizielle Infos der Seoul Tourism Organization",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "Offizielle Seite ansehen",
  foundationInfoLoadingText: "Offizielle Infos werden abgerufen",
  closedDaysLabel: "Ruhetage",
  usageFeeLabel: "Gebühren",
  homepageLabel: "Website",
  addressLabel: "Adresse",
  operatingHoursLabel: "Öffnungszeiten",
  subwayLabel: "U-Bahn",
  notProvidedText: "In den offiziellen Daten nicht angegeben",
  evidenceLabel: "Beleg",
  evidenceSourceText: {
    TEXT: "aus dem Videotext",
    THUMBNAIL: "aus dem Text im Vorschaubild",
  },
  openInMapsLabel: "In Karten öffnen",

  matchDecisionTitle: "So hat die KI entschieden",
  retrievalModeText: {
    HYBRID: "Bedeutungssuche + Stichwortsuche",
    KEYWORD_ONLY: "Nur Stichwortsuche",
  },
  candidateSourceText: {
    VECTOR: "Bedeutung",
    KEYWORD: "Stichwort",
    BOTH: "Bedeutung + Stichwort",
  },
  candidateChosenBadge: "Gewählt",
  judgeSteps: judgeStepMessagesGerman,
  similarityLabel: "Ähnlichkeit",
  noSimilarityText: "Stichwort-Treffer",
  noCandidateChosenText:
    "Keiner dieser Kandidaten wurde als derselbe Ort eingestuft.",

  modelOutputButton: "Vom Modell zurückgegebenes JSON ansehen",
  modelOutputTitle: "Was das Modell zurückgegeben hat",
  modelOutputDescription:
    "Die validierte, strukturierte Ausgabe der beiden KI-Schritte. Alles andere auf dieser Seite stammt aus offiziellen Daten, die per Code abgerufen wurden.",
  extractionOutputLabel: "Schritt 2 · Orte extrahieren",
  matchJudgementOutputLabel: "Schritt 4 · Abgleich bewerten",
  copyLabel: "Kopieren",
  copiedLabel: "Kopiert",
  closeLabel: "Schließen",

  shareButton: "Teilen",
  shareQrButton: "QR-Code",
  shareModalTitle: "Dieses Ergebnis teilen",
  shareModalDescription:
    "Jeder mit dem Link sieht diese Ortskarten. Eingefügte Beschreibungen werden nicht gespeichert.",
  copyLinkLabel: "Link kopieren",
  linkCopiedLabel: "Link kopiert",
  qrCodeLabel: "QR-Code für dieses Ergebnis",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "Orte in Seoul aus einem Kurzvideo"
      : `${placeNames.slice(0, 3).join(", ")} · Orte in Seoul aus einem Kurzvideo`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "Geteiltes Ergebnis"
      : `Geteiltes Ergebnis · gespeichert ${savedAtText} KST`,
  tryYourOwnVideoButton: "Eigenes Video ausprobieren",
  sharedResultLoadingText: "Geteiltes Ergebnis wird geladen",
  sharedResultMissingTitle: "Dieses geteilte Ergebnis ist nicht verfügbar",
  sharedResultMissingDescription:
    "Der Link ist möglicherweise falsch geschrieben oder das Ergebnis ist abgelaufen.",
  confidenceLabel: "Sicherheit",
  confidenceLevelText: { high: "hoch", mid: "mittel", low: "niedrig" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "de"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "de"),
  availableLanguagesLabel: "Offizielle Seite verfügbar auf",
  missingLanguagesLabel: "Noch nicht verfügbar auf",
  formatSourceFetchedAt: (dateTimeText) =>
    `Offizielle Daten, Stand ${dateTimeText} KST`,

  realtimeNowLabel: "Gerade jetzt",
  formatNearArea: (areaName, distanceText) =>
    `Gemessen in ${areaName}, ${distanceText} entfernt`,
  formatMeasuredAt: (clockTimeText) => `Stand ${clockTimeText} KST`,
  forecastLabel: "Nächste Stunden",
  noLiveDataTitle: "Keine Live-Daten zum Andrang",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "Live-Daten gibt es nur für bestätigte Orte.",
    OUT_OF_COVERAGE:
      "Im Umkreis von 1 km um diesen Ort gibt es kein Echtzeit-Messgebiet von Seoul.",
    KEY_NOT_CONFIGURED: "Live-Daten zum Andrang sind noch nicht angebunden.",
    FETCH_FAILED: "Der Echtzeit-Stadtdatendienst von Seoul hat nicht geantwortet.",
  },
  congestionLevelText: {
    여유: "Entspannt",
    보통: "Mäßig",
    "약간 붐빔": "Etwas voll",
    붐빔: "Voll",
  },

  pipelineTitle: "Live-Ablauf",
  pipelineDescription:
    "Für diese Anfrage auf dem Server gemessen. Die KI liest nur Text; jede Suche und jeder API-Aufruf wird per Code ausgeführt.",
  formatTotalElapsed: (elapsedText) => `Gesamt ${elapsedText}`,

  routeSectionTitle: "Route",
  openRouteInGoogleMapsLabel: "Route in Google Maps öffnen",
  mapUnavailableText:
    "Die Karte konnte nicht geladen werden. Die Stopps unten sind weiterhin in Reihenfolge.",
  routeDescription:
    "Bestätigte Orte, sortiert nach dem jeweils nächsten Stopp, mit einer Besuchszeit für jeden Stopp in Reihenfolge, mindestens eine Stunde auseinander, ausgewählt aus den ruhigeren kommenden Stunden.",
  routeDescriptionWithoutLiveData:
    "Bestätigte Orte, sortiert nach dem jeweils nächsten Stopp. Für Besuchszeiten braucht es Live-Daten zum Andrang, die noch nicht angebunden sind.",
  routeDescriptionWithoutForecast:
    "Bestätigte Orte, sortiert nach dem jeweils nächsten Stopp. Für diese Orte gibt es keine Andrangsprognose, daher wird keine Besuchszeit vorgeschlagen.",
  makeRouteButton: "Route erstellen",
  routeNeedsTwoPlaces: "Für eine Route braucht es mindestens 2 bestätigte Orte.",
  formatRouteTotalDistance: (distanceText) => `${distanceText} insgesamt`,
  routeStartLabel: "Start",
  formatDistanceFromPrevious: (distanceText) =>
    `${distanceText} vom vorherigen Stopp`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `Empfohlener Besuch ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `Empfohlener Besuch am nächsten Tag ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "Keine Besuchszeit vorgeschlagen",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "Nur auf Basis der Andrangsprognose. Prüfe die Öffnungszeiten der einzelnen Orte.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "Nur auf Basis von Beispielwerten zum Andrang, nicht von Live-Messungen. Prüfe die Öffnungszeiten der einzelnen Orte.",
  },
  mapLabel: "Karte der Orte",

  notFoundTitle: "Diese Seite gibt es nicht",
  notFoundDescription:
    "Die Adresse ist möglicherweise falsch geschrieben oder die Seite wurde verschoben.",
  notFoundHomeButton: "Zurück zu Orte finden",

  errorTitle: "Wir konnten diese Anfrage nicht abschließen",
  retryLabel: "Erneut versuchen",
  errorTextByCode: {
    INVALID_INPUT:
      "Diese Eingabe konnte nicht verwendet werden. Prüfe den Link oder füge eine Beschreibung ein.",
    ANALYSIS_LIMIT_REACHED: "Das Limit für die Analyse neuer Videos ist erreicht. Bitte versuche es später erneut.",
    RATE_LIMITED: "Zu viele Anfragen. Versuche es in einer Minute erneut.",
    LLM_NOT_CONFIGURED:
      "Die Analyse-Engine ist derzeit nicht verfügbar. Bitte versuche es später erneut.",
    LLM_FAILED: "Das Analysemodell konnte nicht antworten. Bitte versuche es erneut.",
    NOT_FOUND: "Diese Analyse existiert nicht mehr. Starte sie erneut.",
    INTERNAL_ERROR: "Auf dem Server ist ein unerwarteter Fehler aufgetreten.",
    NETWORK_ERROR: "Der Server ist nicht erreichbar. Prüfe deine Verbindung.",
    UNEXPECTED_RESPONSE:
      "Der Dienst hat nicht wie erwartet geantwortet. Bitte versuche es gleich noch einmal.",
  },
  unknownErrorText: "Etwas Unerwartetes ist passiert.",

  footerText:
    "Offizielle Ortsdaten: Seoul Tourism Organization (Visit-Seoul-Daten und deren MCP), Korea Tourism Organization und offene Daten der Stadt Seoul. Live-Daten zum Andrang: Seoul Real-Time City Data.",
  footerTagline: "Das Seoul aus Videos wird zu echten Orten.",
  footerServiceHeading: "Service",
  footerHomeLabel: "Startseite",
  footerPrivacyLabel: "Datenschutzerklärung",
  footerSourcesHeading: "Datenquellen",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "Korea Tourism Organization",
  footerSourceSeoulOpenData: "Seoul Open Data Plaza",
};
