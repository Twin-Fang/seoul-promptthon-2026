import { judgeStepMessagesEnglish } from "./judgeStepMessagesEnglish";
import { toCategoryName } from "@/core/categoryLabels";
import { toEnglishLanguageName } from "@/core/languageLabels";
import { landingMessagesEnglish } from "./landingMessagesEnglish";
import { stepDetailMessagesEnglish } from "./stepDetailMessagesEnglish";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesEnglish } from "./videoTimelineMessagesEnglish";
import { waitingMessagesEnglish } from "./waitingMessagesEnglish";

/** 여행자 화면 문구: 영어 (기본) */
export const travelerMessagesEnglish: TravelerMessages = {
  uiLanguage: "en",
  landing: landingMessagesEnglish,
  videoTimeline: videoTimelineMessagesEnglish,
  waiting: waitingMessagesEnglish,

  travelerScreenLinkLabel: "Find places",
  themeToggleLabel: "Switch light / dark mode",

  urlInputLabel: "YouTube link",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagram Reel? Paste its caption",
  captionPlaceholder:
    "Instagram Reel? Paste its caption or description here. It is read once and not stored.",
  eitherInputHint: "A link or a caption alone is enough.",
  // 결과 머리줄 입력 칸(시안): 안내 문구와 버튼
  compactInputPlaceholder: "Enter a Shorts link or place description",
  compactInputShortPlaceholder: "Shorts link or place",
  compactAnalyzeButton: "Analyze",
  findButton: "Find places",
  emptyInputMessage: "Paste a YouTube link or a caption first.",
  invalidLinkMessage:
    "That doesn't look like a YouTube link. Check the link, or clear it and paste a caption.",
  examplesLabel: "For example:",
  exampleNormalLabel: "Seoul day-trip caption",
  exampleInjectionLabel: "Caption with a hidden instruction",
  exampleLinkLabel: "YouTube Shorts link",
  captionToggleLabel: "Add or edit a caption",

  formatStepResultCount: (resultCount) =>
    resultCount === 1 ? "1 result" : `${resultCount} results`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `${inputTokenText} in / ${outputTokenText} out tokens`,
  stepFailedText: "failed",
  stepSkippedText: "skipped",
  stepDetail: stepDetailMessagesEnglish,
  pipelineStepLabelByStepId: {
    S1: "Gathering what the video says",
    S2: "AI is finding places in Seoul",
    S3: "Checking official Visit Seoul information",
    S4: "Making sure the places match",
    S5: "Getting official Seoul tourism details",
    S6: "Checking Seoul open data",
  },

  newSearchButton: "New search",
  placesSectionTitle: "Places in this video",
  savedResultBadge: "Saved result",
  restoredFromSessionNotice:
    "Showing your last result from this browser tab.",
  formatPlaceCount: (placeCount) =>
    placeCount === 1 ? "1 place found" : `${placeCount} places found`,
  formatElapsed: (elapsedText) => `Done in ${elapsedText}`,
  pastedCaptionTitle: "Pasted caption",
  untitledVideoTitle: "Untitled video",
  metadataHint:
    "Only the title of this video could be read. Paste the caption or description as well for better results.",
  noPlaceTitle: "No Seoul places found",
  noPlaceDescription:
    "This text does not name a place in Seoul. Try pasting the full caption or description.",

  formatResultLanguageNotice: (resultLanguageName) =>
    `These results were found in ${resultLanguageName}, so place names and addresses stay in ${resultLanguageName}.`,
  searchAgainInThisLanguageButton: "Search again in English",

  suspiciousInstructionBadge: "Instruction ignored",
  suspiciousInstructionBody:
    "Instruction-like text was found in this video's text and ignored. The model that reads video text has no tool access.",

  suspiciousInstructionSignalModel: "(noticed by the AI reader)",
  suspiciousInstructionSignalPattern: "(caught by the keyword check)",
  suspiciousInstructionSignalBoth: "(noticed by both the AI reader and the keyword check)",

  insightThemesLabel: "Themes",
  insightHashtagsLabel: "Hashtags",
  insightFoodsLabel: "Food mentioned",
  insightTipsLabel: "Tips from the video",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} at ${placeName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${placeCount === 1 ? "1 place" : `${placeCount} places`} found in ${elapsedText}`,
      `${verifiedPlaceCount} verified against official data`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} not in official data yet`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ Official data",
  stampMissingText: "not in data",
  stampSampleText: "sample",
  stampFallbackTopLabel: "Seoul",

  verifiedBadge: "Official tourism data",
  unverifiedBadge: "Unverified",
  unverifiedBody:
    "We couldn't find official information for this place.",
  locatedStampText: "✓ Located",
  locatedBadgeText: {
    publicData: "Restaurant & cafe license data",
    mapData: "Found on Kakao Map",
  },
  locatedBody:
    "Not in the tourism data, but its location is confirmed. This detail is not saved, so shared results do not show it.",
  phoneLabel: "Phone",
  nearbyButton: "Show nearby",
  nearbyLoadingText: "Looking around",
  nearbyErrorText: "Could not load nearby information.",
  nearbyEmptyText: "Nothing found close by.",
  nearbyFacilitiesTitle: "Transit & facilities",
  nearbyRestaurantsTitle: "Restaurants nearby",
  nearbyEventsTitle: "Events & programs nearby",
  nearbyFacilityTypeText: {
    subway: "Subway",
    bus: "Bus",
    bike: "Public bike",
    toilet: "Toilet",
    touristInformation: "Tourist information",
  },
  formatWalkMinutes: (minutes) => `${minutes} min walk`,
  foundationInfoTitle: "Official info from Seoul Tourism Organization",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "View official page",
  foundationInfoLoadingText: "Looking up official info",
  closedDaysLabel: "Closed",
  usageFeeLabel: "Fees",
  homepageLabel: "Website",
  addressLabel: "Address",
  operatingHoursLabel: "Hours",
  subwayLabel: "Subway",
  notProvidedText: "Not provided in official data",
  evidenceLabel: "Evidence",
  evidenceSourceText: {
    TEXT: "from the video text",
    THUMBNAIL: "from text on the thumbnail",
  },
  openInMapsLabel: "Open in maps",

  matchDecisionTitle: "How AI decided",
  retrievalModeText: {
    HYBRID: "Meaning search + keyword search",
    KEYWORD_ONLY: "Keyword search only",
  },
  candidateSourceText: {
    VECTOR: "Meaning",
    KEYWORD: "Keyword",
    BOTH: "Meaning + keyword",
  },
  candidateChosenBadge: "Chosen",
  judgeSteps: judgeStepMessagesEnglish,
  similarityLabel: "Similarity",
  noSimilarityText: "keyword match",
  noCandidateChosenText:
    "None of these candidates was judged to be the same place.",

  modelOutputButton: "View the JSON the model returned",
  modelOutputTitle: "What the model returned",
  modelOutputDescription:
    "The validated structured output of the two AI steps. Everything else on this page comes from official data, fetched by code.",
  extractionOutputLabel: "Step 2 · Place extraction",
  matchJudgementOutputLabel: "Step 4 · Match judgement",
  copyLabel: "Copy",
  copiedLabel: "Copied",
  closeLabel: "Close",

  shareButton: "Share",
  shareQrButton: "QR code",
  shareModalTitle: "Share this result",
  shareModalDescription:
    "Anyone with the link sees these place cards. Pasted captions are not stored.",
  copyLinkLabel: "Copy link",
  linkCopiedLabel: "Link copied",
  qrCodeLabel: "QR code for this result",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "Seoul places from a short video"
      : `${placeNames.slice(0, 3).join(", ")} · Seoul places from a short video`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "Shared result"
      : `Shared result · saved ${savedAtText} KST`,
  tryYourOwnVideoButton: "Try your own video",
  sharedResultLoadingText: "Loading the shared result",
  sharedResultMissingTitle: "This shared result is not available",
  sharedResultMissingDescription:
    "The link may be mistyped or the result may have expired.",
  confidenceLabel: "Confidence",
  confidenceLevelText: { high: "high", mid: "medium", low: "low" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "en"),
  toLanguageName: toEnglishLanguageName,
  availableLanguagesLabel: "Official page available in",
  missingLanguagesLabel: "Not yet available in",
  formatSourceFetchedAt: (dateTimeText) =>
    `Official data as of ${dateTimeText} KST`,

  realtimeNowLabel: "Right now",
  formatNearArea: (areaName, distanceText) =>
    `Measured at ${areaName}, ${distanceText} away`,
  formatMeasuredAt: (clockTimeText) => `as of ${clockTimeText} KST`,
  forecastLabel: "Next hours",
  noLiveDataTitle: "No live crowd data",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "Live data is only attached to verified places.",
    OUT_OF_COVERAGE:
      "No Seoul real-time monitoring area within 1 km of this place.",
    KEY_NOT_CONFIGURED: "Live crowd data is not connected yet.",
    FETCH_FAILED: "The Seoul real-time city data service did not respond.",
  },
  congestionLevelText: {
    여유: "Relaxed",
    보통: "Moderate",
    "약간 붐빔": "Slightly crowded",
    붐빔: "Crowded",
  },

  pipelineTitle: "Live pipeline",
  pipelineDescription:
    "Measured on the server for this request. AI only reads text; every search and API call is made by code.",
  formatTotalElapsed: (elapsedText) => `Total ${elapsedText}`,

  routeSectionTitle: "Route",
  openRouteInGoogleMapsLabel: "Open route in Google Maps",
  mapUnavailableText:
    "The map could not be loaded. The stops below are still in order.",
  routeDescription:
    "Verified places ordered by nearest next stop, with a visit time for each stop in order, at least an hour apart, picked from the quieter upcoming hours.",
  routeDescriptionWithoutLiveData:
    "Verified places ordered by nearest next stop. Visit-time suggestions need live crowd data, which is not connected yet.",
  routeDescriptionWithoutForecast:
    "Verified places ordered by nearest next stop. No crowd forecast is available for these places, so no visit time is suggested.",
  makeRouteButton: "Make a route",
  routeNeedsTwoPlaces: "A route needs at least 2 verified places.",
  formatRouteTotalDistance: (distanceText) => `${distanceText} in total`,
  routeStartLabel: "Start",
  formatDistanceFromPrevious: (distanceText) =>
    `${distanceText} from the previous stop`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `Suggested visit ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `Suggested visit next day ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "No visit time suggested",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "Based on crowd forecast only. Check each place's opening hours.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "Based on sample crowd values only, not live measurements. Check each place's opening hours.",
  },
  mapLabel: "Places map",

  notFoundTitle: "This page does not exist",
  notFoundDescription:
    "The address may be mistyped, or the page may have moved.",
  notFoundHomeButton: "Back to Find places",

  errorTitle: "We could not finish this request",
  retryLabel: "Try again",
  errorTextByCode: {
    INVALID_INPUT:
      "That input could not be used. Check the link, or paste a caption.",
    ANALYSIS_LIMIT_REACHED: "The limit for analyzing new videos is reached. Please try again later.",
    RATE_LIMITED: "Too many requests. Try again in a minute.",
    LLM_NOT_CONFIGURED:
      "The analysis engine is not available right now. Please try again later.",
    LLM_FAILED: "The analysis model failed to answer. Please try again.",
    NOT_FOUND: "That analysis no longer exists. Run it again.",
    INTERNAL_ERROR: "The server hit an unexpected error.",
    NETWORK_ERROR: "The server could not be reached. Check your connection.",
    UNEXPECTED_RESPONSE:
      "The service did not answer as expected. Please try again in a moment.",
  },
  unknownErrorText: "Something unexpected happened.",

  footerText:
    "Official place data: Seoul Tourism Organization (Visit Seoul data and its MCP), Korea Tourism Organization and Seoul open data. Live crowd data: Seoul Real-Time City Data.",
  footerTagline: "Turning the Seoul you see in videos into real places.",
  footerServiceHeading: "Service",
  footerHomeLabel: "Home",
  footerPrivacyLabel: "Privacy policy",
  footerSourcesHeading: "Data sources",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "Korea Tourism Organization",
  footerSourceSeoulOpenData: "Seoul Open Data Plaza",
};
