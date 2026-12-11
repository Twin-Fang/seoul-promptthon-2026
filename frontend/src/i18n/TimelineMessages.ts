/** 타임라인 화면 문구 (언어별 1벌) */
export interface TimelineMessages {
  pageTitle: string;
  pageLead: string;
  urlInputLabel: string;
  urlInputPlaceholder: string;
  analyzeButton: string;
  invalidLinkMessage: string;
  loadingLabel: string;
  loadingHint: string;
  errorTitle: string;
  // 서버 영어 문구 대신 코드별 안내
  errorTextByCode: Record<string, string>;
  unknownErrorText: string;
  retryButton: string;
  timelineHeading: string;
  scenesLabel: string;
  placesHeading: string;
  nowShowingHeading: string;
  noPlaceInSegment: string;
  noPlacesFound: string;
  speechLabel: string;
  sceneSummaryLabel: string;
  onScreenTextLabel: string;
  officialBadge: string;
  unverifiedBadge: string;
  locatedBadge: string;
  appearsAtLabel: string;
  backToHomeLink: string;
  videoPlayerTitle: string;
  themeToggleLabel: string;
  languageButtonLabel: string;
}
