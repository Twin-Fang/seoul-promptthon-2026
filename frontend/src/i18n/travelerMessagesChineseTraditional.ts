import { judgeStepMessagesChineseTraditional } from "./judgeStepMessagesChineseTraditional";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesChineseTraditional } from "./landingMessagesChineseTraditional";
import { stepDetailMessagesChineseTraditional } from "./stepDetailMessagesChineseTraditional";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesChineseTraditional } from "./videoTimelineMessagesChineseTraditional";
import { waitingMessagesChineseTraditional } from "./waitingMessagesChineseTraditional";

/** 여행자 화면 문구: 중국어 번체 (대만 용어) */
export const travelerMessagesChineseTraditional: TravelerMessages = {
  uiLanguage: "zh-TW",
  landing: landingMessagesChineseTraditional,
  videoTimeline: videoTimelineMessagesChineseTraditional,
  waiting: waitingMessagesChineseTraditional,

  travelerScreenLinkLabel: "尋找景點",
  themeToggleLabel: "切換淺色 / 深色模式",

  urlInputLabel: "YouTube 連結",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagram 連續短片？請貼上文案",
  captionPlaceholder:
    "Instagram 連續短片？請在此貼上文案或說明。只會讀取一次，不會儲存。",
  eitherInputHint: "只填連結或只填文案都可以。",
  compactInputPlaceholder: "輸入 Shorts 連結或景點描述",
  compactInputShortPlaceholder: "連結或景點描述",
  compactAnalyzeButton: "開始分析",
  findButton: "尋找景點",
  emptyInputMessage: "請先貼上 YouTube 連結或文案。",
  invalidLinkMessage:
    "這看起來不是 YouTube 連結。請檢查連結，或清除後貼上文案。",
  examplesLabel: "例如：",
  exampleNormalLabel: "首爾一日遊文案",
  exampleInjectionLabel: "含有隱藏指令的文案",
  exampleLinkLabel: "YouTube Shorts 連結",
  captionToggleLabel: "新增或編輯文案",

  formatStepResultCount: (resultCount) => `${resultCount} 筆結果`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `輸入 ${inputTokenText} / 輸出 ${outputTokenText} 個 token`,
  stepFailedText: "失敗",
  stepSkippedText: "已略過",
  stepDetail: stepDetailMessagesChineseTraditional,
  pipelineStepLabelByStepId: {
    S1: "正在蒐集影片內容",
    S2: "AI 正在尋找首爾景點",
    S3: "正在核對 Visit Seoul 官方資訊",
    S4: "正在確認景點是否相符",
    S5: "正在取得首爾旅遊官方資訊",
    S6: "正在核對首爾開放資料",
  },

  newSearchButton: "重新搜尋",
  placesSectionTitle: "這部影片中的景點",
  savedResultBadge: "已儲存的結果",
  restoredFromSessionNotice: "目前顯示此瀏覽器分頁上次的結果。",
  formatPlaceCount: (placeCount) => `找到 ${placeCount} 個景點`,
  formatElapsed: (elapsedText) => `耗時 ${elapsedText} 完成`,
  pastedCaptionTitle: "已貼上的文案",
  untitledVideoTitle: "未命名影片",
  metadataHint:
    "只讀取到這部影片的標題。同時貼上文案或說明，結果會更準確。",
  noPlaceTitle: "找不到首爾的景點",
  noPlaceDescription:
    "這段文字中沒有提到首爾的景點。請試著貼上完整的文案或說明。",

  formatResultLanguageNotice: (resultLanguageName) =>
    `這些結果是以${resultLanguageName}找到的，所以景點名稱和地址仍為${resultLanguageName}。`,
  searchAgainInThisLanguageButton: "改用繁體中文重新搜尋",

  suspiciousInstructionBadge: "已忽略指令",
  suspiciousInstructionBody:
    "在這部影片的文字中發現類似指令的內容，已予以忽略。讀取影片文字的模型無法使用任何工具。",

  suspiciousInstructionSignalModel: "（由 AI 辨識）",
  suspiciousInstructionSignalPattern: "（由關鍵字檢查發現）",
  suspiciousInstructionSignalBoth: "（AI 與關鍵字檢查皆已發現）",

  insightThemesLabel: "主題",
  insightHashtagsLabel: "主題標籤",
  insightFoodsLabel: "提到的美食",
  insightTipsLabel: "影片中的小提醒",
  formatFoodAtPlace: (foodName, placeName) => `${placeName}的${foodName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `耗時 ${elapsedText} 找到 ${placeCount} 個景點`,
      `${verifiedPlaceCount} 個已透過官方資料確認`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} 個尚未收錄於官方資料`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ 官方資料",
  stampMissingText: "資料中沒有",
  stampSampleText: "範例",
  stampFallbackTopLabel: "首爾",

  verifiedBadge: "官方旅遊資料",
  unverifiedBadge: "未確認",
  unverifiedBody: "找不到這個景點的官方資訊。",
  locatedStampText: "✓ 已確認位置",
  locatedBadgeText: {
    publicData: "餐廳與咖啡廳營業許可資料",
    mapData: "在 Kakao 地圖上找到",
  },
  locatedBody:
    "旅遊資料中沒有收錄，但位置已確認。這項資訊不會被儲存，因此分享的結果中不會顯示。",
  phoneLabel: "電話",
  nearbyButton: "查看周邊",
  nearbyLoadingText: "正在查看周邊",
  nearbyErrorText: "無法載入周邊資訊。",
  nearbyEmptyText: "附近沒有找到相關內容。",
  nearbyFacilitiesTitle: "交通與設施",
  nearbyRestaurantsTitle: "附近的餐廳",
  nearbyEventsTitle: "附近的活動與課程",
  nearbyFacilityTypeText: {
    subway: "地鐵",
    bus: "公車",
    bike: "公共自行車",
    toilet: "公共廁所",
    touristInformation: "旅客服務中心",
  },
  formatWalkMinutes: (minutes) => `步行 ${minutes} 分鐘`,
  foundationInfoTitle: "首爾觀光財團官方資訊",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "查看官方頁面",
  foundationInfoLoadingText: "正在查詢官方資訊",
  closedDaysLabel: "公休日",
  usageFeeLabel: "費用",
  homepageLabel: "網站",
  addressLabel: "地址",
  operatingHoursLabel: "營業時間",
  subwayLabel: "地鐵",
  notProvidedText: "官方資料中未提供",
  evidenceLabel: "依據",
  evidenceSourceText: {
    TEXT: "來自影片文字",
    THUMBNAIL: "來自縮圖上的文字",
  },
  openInMapsLabel: "在地圖中開啟",

  matchDecisionTitle: "AI 如何判斷",
  retrievalModeText: {
    HYBRID: "語意搜尋 + 關鍵字搜尋",
    KEYWORD_ONLY: "僅關鍵字搜尋",
  },
  candidateSourceText: {
    VECTOR: "語意",
    KEYWORD: "關鍵字",
    BOTH: "語意 + 關鍵字",
  },
  candidateChosenBadge: "已選定",
  judgeSteps: judgeStepMessagesChineseTraditional,
  similarityLabel: "相似度",
  noSimilarityText: "關鍵字比對",
  noCandidateChosenText: "沒有候選被判定為同一個景點。",

  modelOutputButton: "查看模型回傳的 JSON",
  modelOutputTitle: "模型回傳的內容",
  modelOutputDescription:
    "這是兩個 AI 步驟經過驗證的結構化輸出。本頁其餘內容皆來自由程式碼取得的官方資料。",
  extractionOutputLabel: "步驟 2 · 景點擷取",
  matchJudgementOutputLabel: "步驟 4 · 比對判斷",
  copyLabel: "複製",
  copiedLabel: "已複製",
  closeLabel: "關閉",

  shareButton: "分享",
  shareQrButton: "QR Code",
  shareModalTitle: "分享這個結果",
  shareModalDescription:
    "拿到連結的人都能看到這些景點卡片。貼上的文案不會被儲存。",
  copyLinkLabel: "複製連結",
  linkCopiedLabel: "連結已複製",
  qrCodeLabel: "此結果的 QR Code",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "短影片中的首爾景點"
      : `${placeNames.slice(0, 3).join("、")} · 短影片中的首爾景點`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "分享的結果"
      : `分享的結果 · 儲存於 ${savedAtText} KST`,
  tryYourOwnVideoButton: "試試你自己的影片",
  sharedResultLoadingText: "正在載入分享的結果",
  sharedResultMissingTitle: "無法檢視這個分享的結果",
  sharedResultMissingDescription: "連結可能有誤，或結果已過期。",
  confidenceLabel: "可信度",
  confidenceLevelText: { high: "高", mid: "中", low: "低" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "zh-TW"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "zh-TW"),
  availableLanguagesLabel: "官方頁面支援的語言",
  missingLanguagesLabel: "尚未支援的語言",
  formatSourceFetchedAt: (dateTimeText) =>
    `官方資料截至 ${dateTimeText} KST`,

  realtimeNowLabel: "現在",
  formatNearArea: (areaName, distanceText) =>
    `測量點：${areaName}，距離 ${distanceText}`,
  formatMeasuredAt: (clockTimeText) => `截至 ${clockTimeText} KST`,
  forecastLabel: "接下來幾小時",
  noLiveDataTitle: "沒有即時人潮資料",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "即時資料僅提供給已確認的景點。",
    OUT_OF_COVERAGE: "該景點 1 公里內沒有首爾即時監測區域。",
    KEY_NOT_CONFIGURED: "即時人潮資料尚未串接。",
    FETCH_FAILED: "首爾即時都市資料服務沒有回應。",
  },
  congestionLevelText: {
    여유: "寬鬆",
    보통: "普通",
    "약간 붐빔": "略為擁擠",
    붐빔: "擁擠",
  },

  pipelineTitle: "即時處理流程",
  pipelineDescription:
    "這是伺服器針對本次請求的實測結果。AI 只負責讀取文字，所有搜尋和 API 呼叫都由程式碼完成。",
  formatTotalElapsed: (elapsedText) => `共 ${elapsedText}`,

  routeSectionTitle: "路線",
  openRouteInGoogleMapsLabel: "在 Google 地圖中開啟路線",
  mapUnavailableText: "無法載入地圖。下方的停靠點仍依順序排列。",
  routeDescription:
    "已確認的景點依「下一站最近」排序，並依序為每一站建議造訪時間：每站至少相隔一小時，並從接下來人潮較少的時段中挑選。",
  routeDescriptionWithoutLiveData:
    "已確認的景點依「下一站最近」排序。建議造訪時間需要即時人潮資料，目前尚未串接。",
  routeDescriptionWithoutForecast:
    "已確認的景點依「下一站最近」排序。這些景點沒有人潮預測，因此不建議造訪時間。",
  makeRouteButton: "規劃路線",
  routeNeedsTwoPlaces: "規劃路線至少需要 2 個已確認的景點。",
  formatRouteTotalDistance: (distanceText) => `共 ${distanceText}`,
  routeStartLabel: "起點",
  formatDistanceFromPrevious: (distanceText) => `距上一站 ${distanceText}`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `建議造訪時間 ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `建議造訪時間 隔天 ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "沒有建議造訪時間",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY: "僅依據人潮預測。請另行確認各景點的營業時間。",
    SAMPLE_CROWD_FORECAST_ONLY:
      "僅依據範例人潮數值，並非即時量測。請另行確認各景點的營業時間。",
  },
  mapLabel: "景點地圖",

  notFoundTitle: "找不到這個頁面",
  notFoundDescription: "網址可能輸入錯誤，或頁面已經移動。",
  notFoundHomeButton: "回到尋找景點",

  errorTitle: "無法完成這次請求",
  retryLabel: "再試一次",
  errorTextByCode: {
    INVALID_INPUT: "無法使用這個輸入。請檢查連結，或貼上文案。",
    ANALYSIS_LIMIT_REACHED: "新影片的分析次數已達上限，請稍後再試。",
    RATE_LIMITED: "請求過於頻繁，請一分鐘後再試。",
    LLM_NOT_CONFIGURED: "分析引擎目前無法使用，請稍後再試。",
    LLM_FAILED: "分析模型未能回應，請再試一次。",
    NOT_FOUND: "這次分析已不存在，請重新執行。",
    INTERNAL_ERROR: "伺服器發生了未預期的錯誤。",
    NETWORK_ERROR: "無法連線到伺服器，請檢查網路連線。",
    UNEXPECTED_RESPONSE: "服務回傳了未預期的結果，請稍後再試。",
  },
  unknownErrorText: "發生了未預期的錯誤。",

  footerText:
    "官方景點資料：首爾觀光財團（Visit Seoul 資料及其 MCP）、韓國觀光公社與首爾開放資料。即時人潮資料：首爾即時都市資料。",
  footerTagline: "把影片裡的首爾，變成真實可去的地方。",
  footerServiceHeading: "服務",
  footerHomeLabel: "首頁",
  footerPrivacyLabel: "隱私權政策",
  footerSourcesHeading: "資料來源",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "韓國觀光公社",
  footerSourceSeoulOpenData: "首爾開放資料廣場",
};
