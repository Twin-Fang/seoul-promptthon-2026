import type { JudgeStepMessages } from "./JudgeStepMessages";
import type {
  EvidenceSource,
  MatchCandidateSource,
  RealtimeUnavailableReason,
  RetrievalMode,
  UiLanguage,
} from "@/api/seoulitApiTypes";
import type { LandingMessages } from "./LandingMessages";
import type { StepDetailMessages } from "./StepDetailMessages";
import type { VideoTimelineMessages } from "./VideoTimelineMessages";
import type { WaitingMessages } from "./WaitingMessages";

/**
 * 여행자 화면 문구 형태 (en, ko 가 같은 키를 채움)
 */
export interface TravelerMessages {
  // 이 문구 묶음의 언어
  uiLanguage: UiLanguage;

  // 첫 화면 구역 문구 (별도 파일)
  landing: LandingMessages;

  // 영상 타임라인 문구 (별도 파일)
  videoTimeline: VideoTimelineMessages;

  // 분석 대기 화면 문구 (별도 파일)
  waiting: WaitingMessages;

  // 상단 바
  travelerScreenLinkLabel: string;
  themeToggleLabel: string;

  // 위치만 확인한 가게
  locatedStampText: string;
  locatedBadgeText: { publicData: string; mapData: string };
  locatedBody: string;
  phoneLabel: string;

  // 주변 정보
  nearbyButton: string;
  nearbyLoadingText: string;
  nearbyErrorText: string;
  nearbyEmptyText: string;
  nearbyFacilitiesTitle: string;
  nearbyRestaurantsTitle: string;
  nearbyEventsTitle: string;
  nearbyFacilityTypeText: Record<"subway" | "bus" | "bike" | "toilet" | "touristInformation", string>;
  formatWalkMinutes: (minutes: number) => string;

  // 서울관광재단 공식 정보
  foundationInfoTitle: string;
  officialPageLabel: string;
  officialPageLinkText: string;
  foundationInfoLoadingText: string;
  closedDaysLabel: string;
  usageFeeLabel: string;
  homepageLabel: string;

  // 입력 폼
  urlInputLabel: string;
  urlInputPlaceholder: string;
  captionLabel: string;
  captionPlaceholder: string;
  eitherInputHint: string;
  // 결과 머리줄 입력 칸 안내 문구: 좁은 폭에서도 잘리지 않는 짧은 형태, 전체 뜻은 compactInputPlaceholder (접근성 이름)
  compactInputShortPlaceholder: string;
  compactInputPlaceholder: string;
  compactAnalyzeButton: string;
  findButton: string;
  emptyInputMessage: string;
  invalidLinkMessage: string;
  examplesLabel: string;
  exampleNormalLabel: string;
  exampleInjectionLabel: string;
  exampleLinkLabel: string;
  // 결과 화면의 접힌 캡션 칸 머리 줄
  captionToggleLabel: string;

  // 진행 표시
  formatStepResultCount: (resultCount: number) => string;
  formatStepTokens: (inputTokenText: string, outputTokenText: string) => string;
  stepFailedText: string;
  stepSkippedText: string;
  // 단계 요약 문장 (별도 파일)
  stepDetail: StepDetailMessages;
  // 단계 ID(S1~S6) > 단계 이름 (진행 표시와 처리 과정 표 공용)
  pipelineStepLabelByStepId: Record<string, string>;

  // 결과 머리
  newSearchButton: string;
  placesSectionTitle: string;
  savedResultBadge: string;
  restoredFromSessionNotice: string;
  formatPlaceCount: (placeCount: number) => string;
  formatElapsed: (elapsedText: string) => string;
  pastedCaptionTitle: string;
  untitledVideoTitle: string;
  metadataHint: string;
  noPlaceTitle: string;
  noPlaceDescription: string;
  // 결과를 찾은 언어와 화면 언어가 다를 때
  formatResultLanguageNotice: (resultLanguageName: string) => string;
  searchAgainInThisLanguageButton: string;

  // 인젝션 경고
  suspiciousInstructionBadge: string;
  suspiciousInstructionBody: string;
  // 어느 쪽이 알아챘는지 (AI 판단, 문형 검사, 둘 다)
  suspiciousInstructionSignalModel: string;
  suspiciousInstructionSignalPattern: string;
  suspiciousInstructionSignalBoth: string;

  // 영상 요약
  insightThemesLabel: string;
  insightHashtagsLabel: string;
  insightFoodsLabel: string;
  insightTipsLabel: string;
  formatFoodAtPlace: (foodName: string, placeName: string) => string;

  // 결과 요약 띠: 찾은 수·걸린 시간·공식 확인 수·데이터에 없는 수 한 문장
  formatResultSummary: (
    placeCount: number,
    elapsedText: string,
    verifiedPlaceCount: number,
    missingPlaceCount: number,
  ) => string;

  // 장소 도장 아래 줄 (공식 확인, 데이터에 없음, 예시), 자치구·분류를 모를 때 위 줄
  stampVerifiedText: string;
  stampMissingText: string;
  stampSampleText: string;
  stampFallbackTopLabel: string;

  // 장소 카드
  verifiedBadge: string;
  unverifiedBadge: string;
  unverifiedBody: string;
  addressLabel: string;
  operatingHoursLabel: string;
  subwayLabel: string;
  notProvidedText: string;
  evidenceLabel: string;
  // 근거를 찾은 곳 > 표시 문구
  evidenceSourceText: Record<EvidenceSource, string>;
  openInMapsLabel: string;

  // AI 판정 과정
  matchDecisionTitle: string;
  retrievalModeText: Record<RetrievalMode, string>;
  candidateSourceText: Record<MatchCandidateSource, string>;
  candidateChosenBadge: string;
  judgeSteps: JudgeStepMessages;
  similarityLabel: string;
  noSimilarityText: string;
  noCandidateChosenText: string;

  // AI가 낸 JSON
  modelOutputButton: string;
  modelOutputTitle: string;
  modelOutputDescription: string;
  extractionOutputLabel: string;
  matchJudgementOutputLabel: string;
  copyLabel: string;
  copiedLabel: string;
  closeLabel: string;

  // 공유
  shareButton: string;
  shareQrButton: string;
  shareModalTitle: string;
  shareModalDescription: string;
  copyLinkLabel: string;
  linkCopiedLabel: string;
  qrCodeLabel: string;
  formatShareTitle: (placeNames: string[]) => string;
  formatSharedResultNotice: (savedAtText: string | null) => string;
  tryYourOwnVideoButton: string;
  sharedResultLoadingText: string;
  sharedResultMissingTitle: string;
  sharedResultMissingDescription: string;
  confidenceLabel: string;
  // 확신도 코드(high, mid, low) > 표시 문구
  confidenceLevelText: Record<string, string>;
  // 분류·언어 코드 > 이 언어의 이름 (원본은 core 의 라벨 파일)
  toCategoryName: (categoryCode: string) => string;
  toLanguageName: (languageCode: string) => string;
  availableLanguagesLabel: string;
  missingLanguagesLabel: string;
  formatSourceFetchedAt: (dateTimeText: string) => string;

  // 실시간
  realtimeNowLabel: string;
  formatNearArea: (areaName: string, distanceText: string) => string;
  formatMeasuredAt: (clockTimeText: string) => string;
  forecastLabel: string;
  noLiveDataTitle: string;
  realtimeUnavailableReasonText: Record<RealtimeUnavailableReason, string>;
  // 도시데이터 혼잡 단계(한국어 원문) > 표시 문구
  congestionLevelText: Record<string, string>;

  // 처리 과정
  pipelineTitle: string;
  pipelineDescription: string;
  formatTotalElapsed: (elapsedText: string) => string;

  // 코스
  routeSectionTitle: string;
  openRouteInGoogleMapsLabel: string;
  mapUnavailableText: string;
  // 코스 설명 3종: 혼잡 예측 있음, 실시간 연동 전, 예측 없음
  routeDescription: string;
  routeDescriptionWithoutLiveData: string;
  routeDescriptionWithoutForecast: string;
  makeRouteButton: string;
  routeNeedsTwoPlaces: string;
  formatRouteTotalDistance: (distanceText: string) => string;
  routeStartLabel: string;
  formatDistanceFromPrevious: (distanceText: string) => string;
  formatSuggestedVisitTime: (clockTimeText: string) => string;
  // 제안 시각이 오늘이 아닐 때 (다음 날 방문 시간대로 넘어간 경우)
  formatNextDaySuggestedVisitTime: (clockTimeText: string) => string;
  noVisitTimeSuggestionText: string;
  // 제안 시각 안내 코드(visitTimeNote) > 한 줄 문구
  visitTimeNoteTextByCode: Record<string, string>;
  mapLabel: string;

  // 없는 주소
  notFoundTitle: string;
  notFoundDescription: string;
  notFoundHomeButton: string;

  // 오류
  errorTitle: string;
  retryLabel: string;
  errorTextByCode: Record<string, string>;
  unknownErrorText: string;

  // 바닥글
  footerText: string;
  footerTagline: string;
  footerServiceHeading: string;
  footerHomeLabel: string;
  footerPrivacyLabel: string;
  footerSourcesHeading: string;
  footerSourceVisitSeoul: string;
  footerSourceKoreaTourism: string;
  footerSourceSeoulOpenData: string;
}
