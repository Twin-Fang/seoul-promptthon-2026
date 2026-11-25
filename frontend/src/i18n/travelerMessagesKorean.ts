import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import type { TravelerMessages } from "./TravelerMessages";

/** 여행자 화면 문구: 한국어 */
export const travelerMessagesKorean: TravelerMessages = {
  uiLanguage: "ko",

  travelerScreenLinkLabel: "여행자 화면",
  languageToggleLabel: "English",
  themeToggleLabel: "라이트 / 다크 모드 전환",

  heroEyebrow: "서울릿 · 쇼츠에서 서울 공식 데이터까지",
  heroTitle: "쇼츠 속 서울 장소를 찾아 드립니다.",
  heroDescription:
    "링크나 캡션을 붙여 넣으세요. 장소마다 서울관광재단 비짓서울 공식 데이터(주소, 운영시간, 지하철)와 실시간 혼잡도를 붙입니다. 없는 정보는 지어내지 않습니다.",

  urlInputLabel: "YouTube 링크",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "인스타그램인가요? 캡션 글을 여기에 붙여 넣으세요",
  captionPlaceholder:
    "릴스나 쇼츠의 캡션·설명 글을 붙여 넣으세요. 글은 한 번 분석하고 저장하지 않습니다.",
  eitherInputHint: "링크와 캡션 중 하나만 있어도 됩니다.",
  findButton: "장소 찾기",
  emptyInputMessage: "YouTube 링크나 캡션을 먼저 넣어 주세요.",
  invalidLinkMessage:
    "YouTube 링크가 아닌 것 같습니다. 링크를 확인하거나, 지우고 캡션을 붙여 넣어 주세요.",
  examplesLabel: "예시로 해 보기",
  exampleNormalLabel: "서울 하루 여행 캡션",
  exampleInjectionLabel: "숨은 명령이 든 캡션",

  progressTitle: "영상 글을 읽는 중",
  progressHint:
    "보통 10초쯤 걸립니다. 아래 단계는 실제 측정값이 오기 전까지의 예상 진행입니다.",
  pipelineStepLabelByStepId: {
    S1: "영상 텍스트 수집",
    S2: "Claude로 장소 추출 (도구 권한 없음)",
    S3: "비짓서울 공식 MCP 검색",
    S4: "후보 중 맞는 곳 판정",
    S5: "공식 상세 정보 가져오기",
    S6: "실시간 혼잡 정보 붙이기",
  },

  formatPlaceCount: (placeCount) => `이 영상에서 장소 ${placeCount}곳을 찾았습니다`,
  formatElapsed: (elapsedText) => `${elapsedText} 걸림`,
  pastedCaptionTitle: "붙여 넣은 캡션",
  untitledVideoTitle: "제목 없는 영상",
  openVideoLabel: "영상 열기",
  metadataHint:
    "이 영상은 제목만 읽을 수 있었습니다. 캡션이나 설명 글도 붙여 넣으면 결과가 좋아집니다.",
  noPlaceTitle: "서울 장소를 찾지 못했습니다",
  noPlaceDescription:
    "이 글에는 서울의 장소 이름이 없습니다. 캡션이나 설명 글 전체를 붙여 넣어 보세요.",

  resultLanguageNotice:
    "아래 결과는 영어로 찾은 것이라 장소 이름과 주소가 영어로 남아 있습니다.",
  searchAgainInThisLanguageButton: "한국어로 다시 찾기",

  suspiciousInstructionBadge: "명령 무시됨",
  suspiciousInstructionBody:
    "이 영상의 글에서 명령처럼 보이는 문구를 발견해 무시했습니다. 영상 글을 읽는 모델에는 도구 권한이 없습니다.",

  verifiedBadge: "✔ 비짓서울 공식 데이터",
  unverifiedBadge: "⚠ 미확인",
  unverifiedBody:
    "비짓서울 데이터에서 찾지 못해 미확인으로 표시합니다. 주소는 지어내지 않으므로 보여 주지 않습니다.",
  addressLabel: "주소",
  operatingHoursLabel: "운영시간",
  subwayLabel: "지하철",
  notProvidedText: "공식 데이터에 없음",
  evidenceLabel: "영상 글 속 근거",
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
    KEY_NOT_CONFIGURED: "이 서버는 아직 실시간 혼잡 정보가 연동되지 않았습니다.",
    FETCH_FAILED: "서울 실시간 도시데이터가 응답하지 않았습니다.",
  },
  congestionLevelText: {
    여유: "여유",
    보통: "보통",
    "약간 붐빔": "약간 붐빔",
    붐빔: "붐빔",
  },

  pipelineTitle: "처리 과정",
  pipelineDescription:
    "이 요청을 서버에서 실제로 잰 값입니다. Claude는 글을 읽고 구조화된 결과만 돌려주며, 검색과 API 호출은 모두 코드가 합니다.",
  pipelineStepHeader: "단계",
  pipelineDurationHeader: "시간",
  pipelineCallsHeader: "호출",
  pipelineResultsHeader: "결과",
  pipelineTokensHeader: "토큰 입력 / 출력",
  pipelineFailedBadge: "실패",
  formatTotalElapsed: (elapsedText) => `전체 ${elapsedText}`,

  routeTitle: "코스",
  routeDescription:
    "공식 확인된 장소를 가까운 순서로 잇고, 장소마다 예측 혼잡이 가장 낮은 시각을 제안합니다.",
  routeDescriptionWithoutLiveData:
    "공식 확인된 장소를 가까운 순서로 잇습니다. 방문 시각 제안에는 실시간 혼잡 정보가 필요한데, 이 서버에는 아직 연동되지 않았습니다.",
  routeDescriptionWithoutForecast:
    "공식 확인된 장소를 가까운 순서로 잇습니다. 이 장소들은 혼잡 예측이 없어 방문 시각은 제안하지 않습니다.",
  makeRouteButton: "코스로 묶기",
  routeNeedsTwoPlaces: "코스는 공식 확인된 장소가 2곳 이상일 때 만들 수 있습니다.",
  formatRouteTotalDistance: (distanceText) => `전체 ${distanceText}`,
  routeStartLabel: "출발",
  formatDistanceFromPrevious: (distanceText) => `앞 장소에서 ${distanceText}`,
  formatSuggestedVisitTime: (clockTimeText) => `추천 방문 ${clockTimeText}`,
  noForecastText: "이 장소는 혼잡 예측이 없습니다",
  mapLoadingText: "지도를 불러오는 중",
  mapLabel: "코스 지도",

  errorTitle: "요청을 끝내지 못했습니다",
  retryLabel: "다시 시도",
  errorTextByCode: {
    INVALID_INPUT: "입력을 쓸 수 없습니다. 링크를 확인하거나 캡션을 붙여 넣어 주세요.",
    RATE_LIMITED: "요청이 너무 많습니다. 1분 뒤에 다시 시도해 주세요.",
    LLM_NOT_CONFIGURED:
      "이 서버는 아직 분석 엔진을 쓸 수 없습니다. 나중에 다시 시도해 주세요.",
    LLM_FAILED: "분석 모델이 답하지 못했습니다. 다시 시도해 주세요.",
    NOT_FOUND: "분석 결과가 더 이상 없습니다. 다시 분석해 주세요.",
    INTERNAL_ERROR: "서버에서 예상하지 못한 오류가 났습니다.",
    NETWORK_ERROR: "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.",
    UNEXPECTED_RESPONSE:
      "서비스가 예상과 다르게 답했습니다. 잠시 뒤 다시 시도해 주세요.",
  },
  unknownErrorText: "예상하지 못한 문제가 생겼습니다.",

  footerText:
    "공식 장소 데이터: 서울관광재단(비짓서울). 실시간 혼잡: 서울 실시간 도시데이터. 지도: © OpenStreetMap contributors.",
};
