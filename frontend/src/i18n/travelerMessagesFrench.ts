import { judgeStepMessagesFrench } from "./judgeStepMessagesFrench";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesFrench } from "./landingMessagesFrench";
import { stepDetailMessagesFrench } from "./stepDetailMessagesFrench";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesFrench } from "./videoTimelineMessagesFrench";
import { waitingMessagesFrench } from "./waitingMessagesFrench";

// 프랑스어 복수 규칙: 0과 1은 단수
const isSingular = (count: number) => count === 0 || count === 1;

/** 여행자 화면 문구: 프랑스어 */
export const travelerMessagesFrench: TravelerMessages = {
  uiLanguage: "fr",
  landing: landingMessagesFrench,
  videoTimeline: videoTimelineMessagesFrench,
  waiting: waitingMessagesFrench,

  travelerScreenLinkLabel: "Trouver des lieux",
  themeToggleLabel: "Basculer entre le mode clair et le mode sombre",

  urlInputLabel: "Lien YouTube",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Un Reel Instagram ? Collez sa légende",
  captionPlaceholder:
    "Un Reel Instagram ? Collez ici sa légende ou sa description. Elle est lue une seule fois et n’est pas conservée.",
  eitherInputHint: "Un lien ou une légende seule suffit.",
  compactInputPlaceholder: "Saisissez un lien Shorts ou la description d’un lieu",
  compactInputShortPlaceholder: "Lien ou lieu",
  compactAnalyzeButton: "Analyser",
  findButton: "Trouver des lieux",
  emptyInputMessage: "Collez d’abord un lien YouTube ou une légende.",
  invalidLinkMessage:
    "Ceci ne ressemble pas à un lien YouTube. Vérifiez le lien, ou effacez-le et collez une légende.",
  examplesLabel: "Par exemple :",
  exampleNormalLabel: "Légende d’une excursion d’une journée à Séoul",
  exampleInjectionLabel: "Légende contenant une instruction cachée",
  exampleLinkLabel: "Lien YouTube Shorts",
  captionToggleLabel: "Ajouter ou modifier une légende",

  formatStepResultCount: (resultCount) =>
    isSingular(resultCount) ? `${resultCount} résultat` : `${resultCount} résultats`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `${inputTokenText} jetons en entrée / ${outputTokenText} en sortie`,
  stepFailedText: "échec",
  stepSkippedText: "ignorée",
  stepDetail: stepDetailMessagesFrench,
  pipelineStepLabelByStepId: {
    S1: "Recueil du contenu de la vidéo",
    S2: "L’IA recherche des lieux à Séoul",
    S3: "Vérification des informations officielles de Visit Seoul",
    S4: "Vérification de la correspondance des lieux",
    S5: "Récupération des informations officielles du tourisme de Séoul",
    S6: "Consultation des données ouvertes de Séoul",
  },

  newSearchButton: "Nouvelle recherche",
  placesSectionTitle: "Lieux de cette vidéo",
  savedResultBadge: "Résultat enregistré",
  restoredFromSessionNotice:
    "Affichage de votre dernier résultat dans cet onglet du navigateur.",
  formatPlaceCount: (placeCount) =>
    isSingular(placeCount) ? `${placeCount} lieu trouvé` : `${placeCount} lieux trouvés`,
  formatElapsed: (elapsedText) => `Terminé en ${elapsedText}`,
  pastedCaptionTitle: "Légende collée",
  untitledVideoTitle: "Vidéo sans titre",
  metadataHint:
    "Seul le titre de cette vidéo a pu être lu. Collez aussi la légende ou la description pour de meilleurs résultats.",
  noPlaceTitle: "Aucun lieu de Séoul trouvé",
  noPlaceDescription:
    "Ce texte ne mentionne aucun lieu de Séoul. Essayez de coller la légende ou la description complète.",

  formatResultLanguageNotice: (resultLanguageName) =>
    `Ces résultats ont été trouvés en ${resultLanguageName} ; les noms de lieux et les adresses restent donc en ${resultLanguageName}.`,
  searchAgainInThisLanguageButton: "Relancer la recherche en français",

  suspiciousInstructionBadge: "Instruction ignorée",
  suspiciousInstructionBody:
    "Un texte ressemblant à une instruction a été repéré dans le texte de cette vidéo et ignoré. Le modèle qui lit le texte de la vidéo n’a accès à aucun outil.",

  suspiciousInstructionSignalModel: "(repéré par l’IA)",
  suspiciousInstructionSignalPattern: "(repéré par la vérification de mots-clés)",
  suspiciousInstructionSignalBoth: "(repéré par l’IA et par la vérification de mots-clés)",

  insightThemesLabel: "Thèmes",
  insightHashtagsLabel: "Hashtags",
  insightFoodsLabel: "Plats mentionnés",
  insightTipsLabel: "Conseils de la vidéo",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} à ${placeName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${isSingular(placeCount) ? `${placeCount} lieu trouvé` : `${placeCount} lieux trouvés`} en ${elapsedText}`,
      `${verifiedPlaceCount} ${isSingular(verifiedPlaceCount) ? "vérifié" : "vérifiés"} avec les données officielles`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} pas encore dans les données officielles`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ Données officielles",
  stampMissingText: "absent des données",
  stampSampleText: "exemple",
  stampFallbackTopLabel: "Séoul",

  verifiedBadge: "Données touristiques officielles",
  unverifiedBadge: "Non vérifié",
  unverifiedBody: "Nous n’avons trouvé aucune information officielle sur ce lieu.",
  locatedStampText: "✓ Localisé",
  locatedBadgeText: {
    publicData: "Données de licences des restaurants et cafés",
    mapData: "Trouvé sur Kakao Map",
  },
  locatedBody:
    "Absent des données touristiques, mais son emplacement est confirmé. Cette information n’est pas enregistrée ; elle n’apparaît donc pas dans les résultats partagés.",
  phoneLabel: "Téléphone",
  nearbyButton: "Voir les alentours",
  nearbyLoadingText: "Recherche aux alentours",
  nearbyErrorText: "Impossible de charger les informations des alentours.",
  nearbyEmptyText: "Rien trouvé à proximité.",
  nearbyFacilitiesTitle: "Transports et équipements",
  nearbyRestaurantsTitle: "Restaurants à proximité",
  nearbyEventsTitle: "Événements et activités à proximité",
  nearbyFacilityTypeText: {
    subway: "Métro",
    bus: "Bus",
    bike: "Vélo en libre-service",
    toilet: "Toilettes",
    touristInformation: "Office de tourisme",
  },
  formatWalkMinutes: (minutes) => `${minutes} min à pied`,
  foundationInfoTitle: "Informations officielles de l’Organisation du tourisme de Séoul",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "Voir la page officielle",
  foundationInfoLoadingText: "Recherche des informations officielles",
  closedDaysLabel: "Jours de fermeture",
  usageFeeLabel: "Tarifs",
  homepageLabel: "Site web",
  addressLabel: "Adresse",
  operatingHoursLabel: "Horaires",
  subwayLabel: "Métro",
  notProvidedText: "Non indiqué dans les données officielles",
  evidenceLabel: "Preuve",
  evidenceSourceText: {
    TEXT: "d’après le texte de la vidéo",
    THUMBNAIL: "d’après le texte de la miniature",
  },
  openInMapsLabel: "Ouvrir dans les cartes",

  matchDecisionTitle: "Comment l’IA a décidé",
  retrievalModeText: {
    HYBRID: "Recherche sémantique + recherche par mots-clés",
    KEYWORD_ONLY: "Recherche par mots-clés uniquement",
  },
  candidateSourceText: {
    VECTOR: "Sémantique",
    KEYWORD: "Mots-clés",
    BOTH: "Sémantique + mots-clés",
  },
  candidateChosenBadge: "Choisi",
  judgeSteps: judgeStepMessagesFrench,
  similarityLabel: "Similarité",
  noSimilarityText: "correspondance par mots-clés",
  noCandidateChosenText:
    "Aucun de ces candidats n’a été jugé identique à ce lieu.",

  modelOutputButton: "Voir le JSON renvoyé par le modèle",
  modelOutputTitle: "Ce que le modèle a renvoyé",
  modelOutputDescription:
    "La sortie structurée et validée des deux étapes d’IA. Tout le reste de cette page provient de données officielles récupérées par du code.",
  extractionOutputLabel: "Étape 2 · Extraction des lieux",
  matchJudgementOutputLabel: "Étape 4 · Jugement de correspondance",
  copyLabel: "Copier",
  copiedLabel: "Copié",
  closeLabel: "Fermer",

  shareButton: "Partager",
  shareQrButton: "QR code",
  shareModalTitle: "Partager ce résultat",
  shareModalDescription:
    "Toute personne disposant du lien verra ces fiches de lieux. Les légendes collées ne sont pas conservées.",
  copyLinkLabel: "Copier le lien",
  linkCopiedLabel: "Lien copié",
  qrCodeLabel: "QR code de ce résultat",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "Lieux de Séoul tirés d’une vidéo courte"
      : `${placeNames.slice(0, 3).join(", ")} · Lieux de Séoul tirés d’une vidéo courte`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "Résultat partagé"
      : `Résultat partagé · enregistré le ${savedAtText} KST`,
  tryYourOwnVideoButton: "Essayer avec votre vidéo",
  sharedResultLoadingText: "Chargement du résultat partagé",
  sharedResultMissingTitle: "Ce résultat partagé n’est pas disponible",
  sharedResultMissingDescription:
    "Le lien comporte peut-être une erreur, ou le résultat a expiré.",
  confidenceLabel: "Confiance",
  confidenceLevelText: { high: "élevée", mid: "moyenne", low: "faible" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "fr"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "fr"),
  availableLanguagesLabel: "Page officielle disponible en",
  missingLanguagesLabel: "Pas encore disponible en",
  formatSourceFetchedAt: (dateTimeText) =>
    `Données officielles au ${dateTimeText} KST`,

  realtimeNowLabel: "En ce moment",
  formatNearArea: (areaName, distanceText) =>
    `Mesuré à ${areaName}, à ${distanceText}`,
  formatMeasuredAt: (clockTimeText) => `à ${clockTimeText} KST`,
  forecastLabel: "Prochaines heures",
  noLiveDataTitle: "Pas de données d’affluence en direct",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "Les données en direct ne sont associées qu’aux lieux vérifiés.",
    OUT_OF_COVERAGE:
      "Aucune zone de suivi en temps réel de Séoul à moins de 1 km de ce lieu.",
    KEY_NOT_CONFIGURED: "Les données d’affluence en direct ne sont pas encore connectées.",
    FETCH_FAILED: "Le service de données urbaines en temps réel de Séoul n’a pas répondu.",
  },
  congestionLevelText: {
    여유: "Calme",
    보통: "Modéré",
    "약간 붐빔": "Assez fréquenté",
    붐빔: "Très fréquenté",
  },

  pipelineTitle: "Traitement en direct",
  pipelineDescription:
    "Mesuré sur le serveur pour cette requête. L’IA se contente de lire du texte ; chaque recherche et chaque appel d’API est fait par du code.",
  formatTotalElapsed: (elapsedText) => `Total ${elapsedText}`,

  routeSectionTitle: "Itinéraire",
  openRouteInGoogleMapsLabel: "Ouvrir l’itinéraire dans Google Maps",
  mapUnavailableText:
    "Impossible de charger la carte. Les étapes ci-dessous restent dans l’ordre.",
  routeDescription:
    "Lieux vérifiés classés par étape suivante la plus proche, avec une heure de visite pour chaque étape, dans l’ordre, espacées d’au moins une heure, choisies parmi les prochaines heures les plus calmes.",
  routeDescriptionWithoutLiveData:
    "Lieux vérifiés classés par étape suivante la plus proche. Les heures de visite suggérées nécessitent des données d’affluence en direct, pas encore connectées.",
  routeDescriptionWithoutForecast:
    "Lieux vérifiés classés par étape suivante la plus proche. Aucune prévision d’affluence n’est disponible pour ces lieux ; aucune heure de visite n’est donc suggérée.",
  makeRouteButton: "Créer un itinéraire",
  routeNeedsTwoPlaces: "Un itinéraire nécessite au moins 2 lieux vérifiés.",
  formatRouteTotalDistance: (distanceText) => `${distanceText} au total`,
  routeStartLabel: "Départ",
  formatDistanceFromPrevious: (distanceText) =>
    `${distanceText} depuis l’étape précédente`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `Visite suggérée à ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `Visite suggérée le lendemain à ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "Aucune heure de visite suggérée",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "Basé uniquement sur les prévisions d’affluence. Vérifiez les horaires d’ouverture de chaque lieu.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "Basé uniquement sur des valeurs d’affluence d’exemple, pas sur des mesures en direct. Vérifiez les horaires d’ouverture de chaque lieu.",
  },
  mapLabel: "Carte des lieux",

  notFoundTitle: "Cette page n’existe pas",
  notFoundDescription:
    "L’adresse comporte peut-être une erreur, ou la page a été déplacée.",
  notFoundHomeButton: "Retour à Trouver des lieux",

  errorTitle: "Nous n’avons pas pu terminer cette demande",
  retryLabel: "Réessayer",
  errorTextByCode: {
    INVALID_INPUT:
      "Cette saisie n’a pas pu être utilisée. Vérifiez le lien ou collez une légende.",
    ANALYSIS_LIMIT_REACHED: "La limite d’analyse de nouvelles vidéos est atteinte. Veuillez réessayer plus tard.",
    RATE_LIMITED: "Trop de requêtes. Réessayez dans une minute.",
    LLM_NOT_CONFIGURED:
      "Le moteur d’analyse n’est pas disponible pour le moment. Veuillez réessayer plus tard.",
    LLM_FAILED: "Le modèle d’analyse n’a pas pu répondre. Veuillez réessayer.",
    NOT_FOUND: "Cette analyse n’existe plus. Relancez-la.",
    INTERNAL_ERROR: "Le serveur a rencontré une erreur inattendue.",
    NETWORK_ERROR: "Impossible de joindre le serveur. Vérifiez votre connexion.",
    UNEXPECTED_RESPONSE:
      "Le service n’a pas répondu comme prévu. Veuillez réessayer dans un instant.",
  },
  unknownErrorText: "Une erreur inattendue s’est produite.",

  footerText:
    "Données officielles des lieux : Organisation du tourisme de Séoul (données Visit Seoul et son MCP), Organisation du tourisme de Corée et données ouvertes de Séoul. Affluence en direct : Données urbaines en temps réel de Séoul.",
  footerTagline: "Transformer le Séoul des vidéos en lieux bien réels.",
  footerServiceHeading: "Service",
  footerHomeLabel: "Accueil",
  footerPrivacyLabel: "Politique de confidentialité",
  footerSourcesHeading: "Sources des données",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "Organisation du tourisme de Corée",
  footerSourceSeoulOpenData: "Place des données ouvertes de Séoul",
};
