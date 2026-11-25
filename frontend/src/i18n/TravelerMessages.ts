import type {
  RealtimeUnavailableReason,
  UiLanguage,
} from "@/api/seoulitApiTypes";

/**
 * 여행자 화면 문구 형태 (en, ko 가 같은 키를 채움)
 */
export interface TravelerMessages {
  // 이 문구 묶음의 언어
  uiLanguage: UiLanguage;

  // 상단 바
  travelerScreenLinkLabel: string;
  languageToggleLabel: string;
  themeToggleLabel: string;

  // 첫 화면
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;

  // 입력 폼
  urlInputLabel: string;
  urlInputPlaceholder: string;
  captionLabel: string;
  captionPlaceholder: string;
  eitherInputHint: string;
  findButton: string;
  emptyInputMessage: string;
  invalidLinkMessage: string;
  examplesLabel: string;
  exampleNormalLabel: string;
  exampleInjectionLabel: string;

  // 진행 표시
  progressTitle: string;
  progressHint: string;
  // 단계 ID(S1~S6) > 단계 이름 (진행 표시와 처리 과정 표 공용)
  pipelineStepLabelByStepId: Record<string, string>;

  // 결과 머리
  formatPlaceCount: (placeCount: number) => string;
  formatElapsed: (elapsedText: string) => string;
  pastedCaptionTitle: string;
  untitledVideoTitle: string;
  openVideoLabel: string;
  metadataHint: string;
  noPlaceTitle: string;
  noPlaceDescription: string;
  // 결과를 찾은 언어와 화면 언어가 다를 때
  resultLanguageNotice: string;
  searchAgainInThisLanguageButton: string;

  // 인젝션 경고
  suspiciousInstructionBadge: string;
  suspiciousInstructionBody: string;

  // 장소 카드
  verifiedBadge: string;
  unverifiedBadge: string;
  unverifiedBody: string;
  addressLabel: string;
  operatingHoursLabel: string;
  subwayLabel: string;
  notProvidedText: string;
  evidenceLabel: string;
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

  // 처리 과정 패널
  pipelineTitle: string;
  pipelineDescription: string;
  pipelineStepHeader: string;
  pipelineDurationHeader: string;
  pipelineCallsHeader: string;
  pipelineResultsHeader: string;
  pipelineTokensHeader: string;
  pipelineFailedBadge: string;
  formatTotalElapsed: (elapsedText: string) => string;

  // 코스
  routeTitle: string;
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
  noForecastText: string;
  mapLoadingText: string;
  mapLabel: string;

  // 오류
  errorTitle: string;
  retryLabel: string;
  errorTextByCode: Record<string, string>;
  unknownErrorText: string;

  // 바닥글
  footerText: string;
}
