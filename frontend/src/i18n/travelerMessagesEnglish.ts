import { toCategoryName } from "@/core/categoryLabels";
import { toEnglishLanguageName } from "@/core/languageLabels";
import type { TravelerMessages } from "./TravelerMessages";

/** 여행자 화면 문구: 영어 (기본) */
export const travelerMessagesEnglish: TravelerMessages = {
  uiLanguage: "en",

  travelerScreenLinkLabel: "Traveler",
  languageToggleLabel: "한국어",
  themeToggleLabel: "Switch light / dark mode",

  heroEyebrow: "SEOULIT · Shorts to official Seoul data",
  heroTitle: "Find the Seoul places in a short video.",
  heroDescription:
    "Paste a link or a caption. Every place is matched against the Seoul Tourism Organization's official Visit Seoul data: address, hours, subway and live crowd levels. Nothing is made up.",

  urlInputLabel: "YouTube link",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagram? Paste the caption text here",
  captionPlaceholder:
    "Paste the caption or description of a Reel or Short. The text is analysed once and not stored.",
  eitherInputHint: "A link or a caption alone is enough.",
  findButton: "Find places",
  emptyInputMessage: "Paste a YouTube link or a caption first.",
  invalidLinkMessage:
    "That doesn't look like a YouTube link. Check the link, or clear it and paste a caption.",
  examplesLabel: "Try an example",
  exampleNormalLabel: "Seoul day-trip caption",
  exampleInjectionLabel: "Caption with a hidden instruction",

  progressTitle: "Reading the video",
  progressHint:
    "Usually about 10 seconds. The steps below are an estimate until the measured result arrives.",
  pipelineStepLabelByStepId: {
    S1: "Collect the video text",
    S2: "Extract places with Claude (no tool access)",
    S3: "Search the official Visit Seoul MCP",
    S4: "Judge which candidate really matches",
    S5: "Fetch official details",
    S6: "Attach live crowd data",
  },

  formatPlaceCount: (placeCount) =>
    placeCount === 1
      ? "1 place found in this video"
      : `${placeCount} places found in this video`,
  formatElapsed: (elapsedText) => `Done in ${elapsedText}`,
  pastedCaptionTitle: "Pasted caption",
  untitledVideoTitle: "Untitled video",
  openVideoLabel: "Open video",
  metadataHint:
    "Only the title of this video could be read. Paste the caption or description as well for better results.",
  noPlaceTitle: "No Seoul places found",
  noPlaceDescription:
    "This text does not name a place in Seoul. Try pasting the full caption or description.",

  resultLanguageNotice:
    "These results were found in Korean, so place names and addresses are still in Korean.",
  searchAgainInThisLanguageButton: "Search again in English",

  suspiciousInstructionBadge: "Instruction ignored",
  suspiciousInstructionBody:
    "Instruction-like text was found in this video's text and ignored. The model that reads video text has no tool access.",

  verifiedBadge: "✔ Visit Seoul official data",
  unverifiedBadge: "⚠ Unverified",
  unverifiedBody:
    "Not found in Visit Seoul data: shown as unverified. No address is shown, because we do not invent one.",
  addressLabel: "Address",
  operatingHoursLabel: "Hours",
  subwayLabel: "Subway",
  notProvidedText: "Not provided in official data",
  evidenceLabel: "Evidence in the video text",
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
    KEY_NOT_CONFIGURED: "Live crowd data is not connected on this server yet.",
    FETCH_FAILED: "The Seoul real-time city data service did not respond.",
  },
  congestionLevelText: {
    여유: "Relaxed",
    보통: "Moderate",
    "약간 붐빔": "Slightly crowded",
    붐빔: "Crowded",
  },

  pipelineTitle: "How this was processed",
  pipelineDescription:
    "Measured on the server for this request. Claude only reads text and returns structured data; every search and API call is made by code.",
  pipelineStepHeader: "Step",
  pipelineDurationHeader: "Time",
  pipelineCallsHeader: "Calls",
  pipelineResultsHeader: "Results",
  pipelineTokensHeader: "Tokens in / out",
  pipelineFailedBadge: "failed",
  formatTotalElapsed: (elapsedText) => `Total ${elapsedText}`,

  routeTitle: "Route",
  routeDescription:
    "Verified places ordered by nearest next stop, with the least crowded forecast time for each.",
  routeDescriptionWithoutLiveData:
    "Verified places ordered by nearest next stop. Visit-time suggestions need live crowd data, which is not set up on this server yet.",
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
  noForecastText: "No crowd forecast for this place",
  mapLoadingText: "Loading map",
  mapLabel: "Route map",

  errorTitle: "We could not finish this request",
  retryLabel: "Try again",
  errorTextByCode: {
    INVALID_INPUT:
      "That input could not be used. Check the link, or paste a caption.",
    RATE_LIMITED: "Too many requests. Try again in a minute.",
    LLM_NOT_CONFIGURED:
      "The analysis engine is not available on this server yet. Please try again later.",
    LLM_FAILED: "The analysis model failed to answer. Please try again.",
    NOT_FOUND: "That analysis no longer exists. Run it again.",
    INTERNAL_ERROR: "The server hit an unexpected error.",
    NETWORK_ERROR: "The server could not be reached. Check your connection.",
    UNEXPECTED_RESPONSE:
      "The service did not answer as expected. Please try again in a moment.",
  },
  unknownErrorText: "Something unexpected happened.",

  footerText:
    "Official place data: Seoul Tourism Organization (Visit Seoul). Live crowd data: Seoul Real-Time City Data. Map: © OpenStreetMap contributors.",
};
