import { judgeStepMessagesKorean } from "./judgeStepMessagesKorean";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { landingMessagesKorean } from "./landingMessagesKorean";
import { stepDetailMessagesKorean } from "./stepDetailMessagesKorean";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesKorean } from "./videoTimelineMessagesKorean";
import { waitingMessagesKorean } from "./waitingMessagesKorean";

/** 여행자 화면 문구: 한국어 */
export const travelerMessagesKorean: TravelerMessages = {
  uiLanguage: "ko",
  landing: landingMessagesKorean,
  videoTimeline: videoTimelineMessagesKorean,
  waiting: waitingMessagesKorean,

  travelerScreenLinkLabel: "장소 찾기",
  themeToggleLabel: "라이트 / 다크 모드 전환",

  urlInputLabel: "YouTube 링크",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "인스타그램 릴스라면 캡션을 붙여 넣으세요",
  captionPlaceholder:
    "인스타그램 릴스라면 캡션이나 설명 글을 붙여 넣으세요. 한 번 읽고 저장하지 않습니다.",
  eitherInputHint: "링크와 캡션 중 하나만 있어도 됩니다.",
  // 결과 머리줄 입력 칸(시안): 안내 문구와 버튼
  compactInputPlaceholder: "쇼츠 링크나 장소 설명을 입력하세요",
  compactAnalyzeButton: "분석하기",
  findButton: "장소 찾기",
  emptyInputMessage: "YouTube 링크나 캡션을 먼저 넣어 주세요.",
  invalidLinkMessage:
    "YouTube 링크가 아닌 것 같습니다. 링크를 확인하거나, 지우고 캡션을 붙여 넣어 주세요.",
  examplesLabel: "예시:",
  exampleNormalLabel: "서울 하루 여행 캡션",
  exampleInjectionLabel: "숨은 명령이 든 캡션",
  exampleLinkLabel: "YouTube 쇼츠 링크",
  captionToggleLabel: "캡션 넣기 · 고치기",

  formatStepResultCount: (resultCount) => `결과 ${resultCount}건`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `토큰 입력 ${inputTokenText} / 출력 ${outputTokenText}`,
  stepFailedText: "실패",
  stepSkippedText: "건너뜀",
  stepDetail: stepDetailMessagesKorean,
  pipelineStepLabelByStepId: {
    S1: "영상 속 이야기를 모으고 있어요",
    S2: "AI가 서울 장소를 찾고 있어요",
    S3: "비짓서울 공식 관광정보를 조회하고 있어요",
    S4: "찾은 장소가 맞는지 확인하고 있어요",
    S5: "서울 관광데이터 MCP에서 상세 정보를 가져오고 있어요",
    S6: "서울 공공데이터를 조회하고 있어요",
  },

  newSearchButton: "새로 찾기",
  placesSectionTitle: "이 영상 속 장소",
  savedResultBadge: "저장된 결과",
  restoredFromSessionNotice: "이 탭에서 마지막으로 찾은 결과입니다.",
  formatPlaceCount: (placeCount) => `장소 ${placeCount}곳`,
  formatElapsed: (elapsedText) => `${elapsedText} 걸림`,
  pastedCaptionTitle: "붙여 넣은 캡션",
  untitledVideoTitle: "제목 없는 영상",
  metadataHint:
    "이 영상은 제목만 읽을 수 있었습니다. 캡션이나 설명 글도 붙여 넣으면 결과가 좋아집니다.",
  noPlaceTitle: "서울 장소를 찾지 못했습니다",
  noPlaceDescription:
    "이 글에는 서울의 장소 이름이 없습니다. 캡션이나 설명 글 전체를 붙여 넣어 보세요.",

  formatResultLanguageNotice: (resultLanguageName) =>
    `아래 결과의 검색 언어는 ${resultLanguageName}입니다. 장소 이름과 주소도 같은 언어로 보여요.`,
  searchAgainInThisLanguageButton: "한국어로 다시 찾기",

  suspiciousInstructionBadge: "명령 무시됨",
  suspiciousInstructionBody:
    "이 영상의 글에서 명령처럼 보이는 문구를 발견해 무시했습니다. 영상 글을 읽는 모델에는 도구 권한이 없습니다.",

  suspiciousInstructionSignalModel: "(AI가 알아챔)",
  suspiciousInstructionSignalPattern: "(문형 검사에 걸림)",
  suspiciousInstructionSignalBoth: "(AI와 문형 검사 모두 알아챔)",

  insightThemesLabel: "주제",
  insightHashtagsLabel: "해시태그",
  insightFoodsLabel: "언급된 음식",
  insightTipsLabel: "영상 속 팁",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} (${placeName})`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${elapsedText} 만에 장소 ${placeCount}곳`,
      `공식 데이터 확인 ${verifiedPlaceCount}곳`,
      ...(missingPlaceCount > 0
        ? [`공식 데이터에 아직 없음 ${missingPlaceCount}곳`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ 공식 데이터",
  stampMissingText: "데이터에 없음",
  stampSampleText: "예시",
  stampFallbackTopLabel: "서울",

  verifiedBadge: "공식 관광 데이터",
  unverifiedBadge: "미확인",
  unverifiedBody:
    "공식 관광정보를 찾을 수 없어요.",
  addressLabel: "주소",
  locatedStampText: "✓ 위치 확인",
  locatedBadgeText: {
    publicData: "음식점·카페 인허가 데이터",
    mapData: "카카오 지도에서 확인",
  },
  locatedBody:
    "관광 데이터에는 없지만 위치를 확인한 가게입니다. 이 정보는 저장하지 않아 공유 결과에는 보이지 않습니다.",
  phoneLabel: "전화",
  nearbyButton: "주변 보기",
  nearbyLoadingText: "주변 정보를 찾는 중",
  nearbyErrorText: "주변 정보를 불러오지 못했습니다.",
  nearbyEmptyText: "가까운 곳에서 찾은 정보가 없습니다.",
  nearbyFacilitiesTitle: "교통·편의시설",
  nearbyRestaurantsTitle: "근처 맛집",
  nearbyEventsTitle: "근처 행사·체험",
  nearbyFacilityTypeText: {
    subway: "지하철",
    bus: "버스",
    bike: "따릉이",
    toilet: "화장실",
    touristInformation: "관광안내소",
  },
  formatWalkMinutes: (minutes) => `걸어서 ${minutes}분`,
  foundationInfoTitle: "서울관광재단 공식 정보",
  officialPageLabel: "비짓서울",
  officialPageLinkText: "공식 페이지 보기",
  foundationInfoLoadingText: "서울관광재단 정보를 찾는 중",
  closedDaysLabel: "휴무일",
  usageFeeLabel: "요금",
  homepageLabel: "홈페이지",
  operatingHoursLabel: "운영시간",
  subwayLabel: "지하철",
  notProvidedText: "공식 데이터에 없음",
  evidenceLabel: "근거",
  evidenceSourceText: {
    TEXT: "영상 글에서",
    THUMBNAIL: "썸네일 속 글자에서",
  },
  openInMapsLabel: "지도에서 열기",

  matchDecisionTitle: "AI 판정 과정",
  retrievalModeText: {
    HYBRID: "의미 검색 + 키워드 검색",
    KEYWORD_ONLY: "키워드 검색만",
  },
  candidateSourceText: {
    VECTOR: "의미",
    KEYWORD: "키워드",
    BOTH: "의미 + 키워드",
  },
  candidateChosenBadge: "선택됨",
  judgeSteps: judgeStepMessagesKorean,
  similarityLabel: "유사도",
  noSimilarityText: "키워드 일치",
  noCandidateChosenText: "이 후보 중 같은 장소로 판정된 곳이 없습니다.",

  modelOutputButton: "AI가 낸 JSON 보기",
  modelOutputTitle: "모델이 돌려준 값",
  modelOutputDescription:
    "AI 두 단계의 검증된 구조화 출력입니다. 이 화면의 나머지 정보는 코드가 공식 데이터에서 가져왔습니다.",
  extractionOutputLabel: "2단계 · 장소 추출",
  matchJudgementOutputLabel: "4단계 · 대조 판정",
  copyLabel: "복사",
  copiedLabel: "복사됨",
  closeLabel: "닫기",

  shareButton: "공유",
  shareQrButton: "QR 코드",
  shareModalTitle: "이 결과 공유",
  shareModalDescription:
    "링크를 받은 사람은 이 장소 카드를 볼 수 있습니다. 붙여 넣은 캡션은 저장하지 않습니다.",
  copyLinkLabel: "링크 복사",
  linkCopiedLabel: "링크 복사됨",
  qrCodeLabel: "이 결과의 QR 코드",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "쇼츠 속 서울 장소"
      : `${placeNames.slice(0, 3).join(", ")} · 쇼츠 속 서울 장소`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null ? "공유된 결과" : `공유된 결과 · ${savedAtText} 저장`,
  tryYourOwnVideoButton: "내 영상으로 해 보기",
  sharedResultLoadingText: "공유된 결과를 불러오는 중",
  sharedResultMissingTitle: "이 공유 결과를 볼 수 없습니다",
  sharedResultMissingDescription:
    "주소가 잘못됐거나 결과 보관 기간이 지났을 수 있습니다.",
  confidenceLabel: "확신도",
  confidenceLevelText: { high: "높음", mid: "보통", low: "낮음" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "ko"),
  toLanguageName: toKoreanLanguageName,
  availableLanguagesLabel: "공식 페이지가 있는 언어",
  missingLanguagesLabel: "아직 없는 언어",
  formatSourceFetchedAt: (dateTimeText) => `공식 데이터 기준 ${dateTimeText}`,

  realtimeNowLabel: "지금",
  formatNearArea: (areaName, distanceText) =>
    `${areaName} 측정값 (${distanceText} 거리)`,
  formatMeasuredAt: (clockTimeText) => `${clockTimeText} 기준`,
  forecastLabel: "앞으로",
  noLiveDataTitle: "실시간 혼잡 정보 없음",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "실시간 정보는 공식 확인된 장소에만 붙습니다.",
    OUT_OF_COVERAGE: "이 장소 1km 안에 서울 실시간 측정 지역이 없습니다.",
    KEY_NOT_CONFIGURED: "실시간 혼잡 정보가 아직 연동되지 않았습니다.",
    FETCH_FAILED: "서울 실시간 도시데이터가 응답하지 않았습니다.",
  },
  congestionLevelText: {
    여유: "여유",
    보통: "보통",
    "약간 붐빔": "약간 붐빔",
    붐빔: "붐빔",
  },

  pipelineTitle: "실시간 처리 과정",
  pipelineDescription:
    "이 요청을 서버에서 실제로 잰 값입니다. AI는 글만 읽고, 검색과 API 호출은 모두 코드가 합니다.",
  formatTotalElapsed: (elapsedText) => `전체 ${elapsedText}`,

  routeSectionTitle: "코스",
  openRouteInGoogleMapsLabel: "Google 지도에서 경로 열기",
  mapUnavailableText: "지도를 불러오지 못했습니다. 아래 순서는 그대로 볼 수 있습니다.",
  routeDescription:
    "공식 확인된 장소를 가까운 순서로 잇고, 순서대로 1시간 이상 간격을 두어 덜 붐비는 시각을 제안합니다.",
  routeDescriptionWithoutLiveData:
    "공식 확인된 장소를 가까운 순서로 잇습니다. 방문 시각 제안에는 실시간 혼잡 정보가 필요한데, 아직 연동되지 않았습니다.",
  routeDescriptionWithoutForecast:
    "공식 확인된 장소를 가까운 순서로 잇습니다. 이 장소들은 혼잡 예측이 없어 방문 시각은 제안하지 않습니다.",
  makeRouteButton: "코스로 묶기",
  routeNeedsTwoPlaces: "코스는 공식 확인된 장소가 2곳 이상일 때 만들 수 있습니다.",
  formatRouteTotalDistance: (distanceText) => `전체 ${distanceText}`,
  routeStartLabel: "출발",
  formatDistanceFromPrevious: (distanceText) => `앞 장소에서 ${distanceText}`,
  formatSuggestedVisitTime: (clockTimeText) => `추천 방문 ${clockTimeText}`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `추천 방문 다음 날 ${clockTimeText}`,
  noVisitTimeSuggestionText: "방문 시각 제안 없음",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "혼잡 예측만 반영한 시각입니다. 장소별 운영시간을 확인하세요.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "실측이 아닌 예시 혼잡 값만 반영한 시각입니다. 장소별 운영시간을 확인하세요.",
  },
  mapLabel: "장소 지도",

  notFoundTitle: "없는 페이지입니다",
  notFoundDescription: "주소가 잘못됐거나 페이지가 옮겨졌을 수 있습니다.",
  notFoundHomeButton: "장소 찾기로 돌아가기",

  errorTitle: "요청을 끝내지 못했습니다",
  retryLabel: "다시 시도",
  errorTextByCode: {
    INVALID_INPUT: "입력을 쓸 수 없습니다. 링크를 확인하거나 캡션을 붙여 넣어 주세요.",
    ANALYSIS_LIMIT_REACHED: "지금은 새 영상을 분석할 수 있는 횟수를 다 썼어요. 잠시 뒤에 다시 시도해 주세요.",
    RATE_LIMITED: "요청이 너무 많습니다. 1분 뒤에 다시 시도해 주세요.",
    LLM_NOT_CONFIGURED:
      "지금은 분석 엔진을 쓸 수 없습니다. 나중에 다시 시도해 주세요.",
    LLM_FAILED: "분석 모델이 답하지 못했습니다. 다시 시도해 주세요.",
    NOT_FOUND: "분석 결과가 더 이상 없습니다. 다시 분석해 주세요.",
    INTERNAL_ERROR: "서버에서 예상하지 못한 오류가 났습니다.",
    NETWORK_ERROR: "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.",
    UNEXPECTED_RESPONSE:
      "서비스가 예상과 다르게 답했습니다. 잠시 뒤 다시 시도해 주세요.",
  },
  unknownErrorText: "예상하지 못한 문제가 생겼습니다.",

  footerText:
    "공식 장소 데이터: 서울관광재단(비짓서울 데이터, 재단 MCP)·한국관광공사·서울시 공공데이터. 실시간 혼잡: 서울 실시간 도시데이터.",
  footerTagline: "영상 속 서울을 실제 장소로 이어 줍니다.",
  footerServiceHeading: "서비스",
  footerHomeLabel: "홈",
  footerPrivacyLabel: "개인정보처리방침",
  footerSourcesHeading: "데이터 출처",
  footerSourceVisitSeoul: "비짓서울",
  footerSourceKoreaTourism: "한국관광공사",
  footerSourceSeoulOpenData: "서울 열린데이터광장",
};
