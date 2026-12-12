import { judgeStepMessagesChineseSimplified } from "./judgeStepMessagesChineseSimplified";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesChineseSimplified } from "./landingMessagesChineseSimplified";
import { stepDetailMessagesChineseSimplified } from "./stepDetailMessagesChineseSimplified";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesChineseSimplified } from "./videoTimelineMessagesChineseSimplified";
import { waitingMessagesChineseSimplified } from "./waitingMessagesChineseSimplified";

/** 여행자 화면 문구: 중국어 간체 */
export const travelerMessagesChineseSimplified: TravelerMessages = {
  uiLanguage: "zh-CN",
  landing: landingMessagesChineseSimplified,
  videoTimeline: videoTimelineMessagesChineseSimplified,
  waiting: waitingMessagesChineseSimplified,

  travelerScreenLinkLabel: "查找地点",
  themeToggleLabel: "切换浅色 / 深色模式",

  urlInputLabel: "YouTube 链接",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagram Reels？请粘贴文案",
  captionPlaceholder:
    "Instagram Reels？请在此粘贴文案或简介。仅读取一次，不会保存。",
  eitherInputHint: "只填链接或只填文案都可以。",
  compactInputPlaceholder: "输入 Shorts 链接或地点描述",
  compactInputShortPlaceholder: "链接或地点描述",
  compactAnalyzeButton: "开始分析",
  findButton: "查找地点",
  emptyInputMessage: "请先粘贴 YouTube 链接或文案。",
  invalidLinkMessage:
    "这似乎不是 YouTube 链接。请检查链接，或清空后粘贴文案。",
  examplesLabel: "例如：",
  exampleNormalLabel: "首尔一日游文案",
  exampleInjectionLabel: "含隐藏指令的文案",
  exampleLinkLabel: "YouTube Shorts 链接",
  captionToggleLabel: "添加或编辑文案",

  formatStepResultCount: (resultCount) => `${resultCount} 条结果`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `输入 ${inputTokenText} / 输出 ${outputTokenText} 个 token`,
  stepFailedText: "失败",
  stepSkippedText: "已跳过",
  stepDetail: stepDetailMessagesChineseSimplified,
  pipelineStepLabelByStepId: {
    S1: "正在收集视频内容",
    S2: "AI 正在查找首尔地点",
    S3: "正在核对 Visit Seoul 官方信息",
    S4: "正在确认地点是否匹配",
    S5: "正在获取首尔旅游官方信息",
    S6: "正在核对首尔开放数据",
  },

  newSearchButton: "重新搜索",
  placesSectionTitle: "这个视频里的地点",
  savedResultBadge: "已保存的结果",
  restoredFromSessionNotice: "正在显示此浏览器标签页上次的结果。",
  formatPlaceCount: (placeCount) => `找到 ${placeCount} 个地点`,
  formatElapsed: (elapsedText) => `用时 ${elapsedText} 完成`,
  pastedCaptionTitle: "已粘贴的文案",
  untitledVideoTitle: "无标题视频",
  metadataHint:
    "只读取到了这个视频的标题。同时粘贴文案或简介，结果会更准确。",
  noPlaceTitle: "未找到首尔的地点",
  noPlaceDescription:
    "这段文字中没有提到首尔的地点。请试着粘贴完整的文案或简介。",

  formatResultLanguageNotice: (resultLanguageName) =>
    `这些结果是用${resultLanguageName}找到的，所以地点名称和地址仍为${resultLanguageName}。`,
  searchAgainInThisLanguageButton: "用简体中文重新搜索",

  suspiciousInstructionBadge: "已忽略指令",
  suspiciousInstructionBody:
    "在这个视频的文字中发现了类似指令的内容，已被忽略。读取视频文字的模型无法使用任何工具。",

  suspiciousInstructionSignalModel: "（由 AI 识别）",
  suspiciousInstructionSignalPattern: "（由关键词检查发现）",
  suspiciousInstructionSignalBoth: "（AI 与关键词检查均已发现）",

  insightThemesLabel: "主题",
  insightHashtagsLabel: "话题标签",
  insightFoodsLabel: "提到的美食",
  insightTipsLabel: "视频里的小贴士",
  formatFoodAtPlace: (foodName, placeName) => `${placeName}的${foodName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `用时 ${elapsedText} 找到 ${placeCount} 个地点`,
      `${verifiedPlaceCount} 个已通过官方数据核实`,
      ...(missingPlaceCount > 0
        ? [`${missingPlaceCount} 个暂未收录于官方数据`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ 官方数据",
  stampMissingText: "数据中没有",
  stampSampleText: "示例",
  stampFallbackTopLabel: "首尔",

  verifiedBadge: "官方旅游数据",
  unverifiedBadge: "未核实",
  unverifiedBody: "没有找到这个地点的官方信息。",
  locatedStampText: "✓ 已确认位置",
  locatedBadgeText: {
    publicData: "餐厅与咖啡馆营业许可数据",
    mapData: "在 Kakao 地图上找到",
  },
  locatedBody:
    "旅游数据中没有收录，但位置已确认。这项信息不会被保存，因此分享的结果中不会显示。",
  phoneLabel: "电话",
  nearbyButton: "查看周边",
  nearbyLoadingText: "正在查看周边",
  nearbyErrorText: "无法加载周边信息。",
  nearbyEmptyText: "附近没有找到相关内容。",
  nearbyFacilitiesTitle: "交通与设施",
  nearbyRestaurantsTitle: "附近的餐厅",
  nearbyEventsTitle: "附近的活动与项目",
  nearbyFacilityTypeText: {
    subway: "地铁",
    bus: "公交",
    bike: "公共自行车",
    toilet: "公共厕所",
    touristInformation: "旅游咨询处",
  },
  formatWalkMinutes: (minutes) => `步行 ${minutes} 分钟`,
  foundationInfoTitle: "首尔旅游财团官方信息",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "查看官方页面",
  foundationInfoLoadingText: "正在查询官方信息",
  closedDaysLabel: "休息日",
  usageFeeLabel: "费用",
  homepageLabel: "网站",
  addressLabel: "地址",
  operatingHoursLabel: "营业时间",
  subwayLabel: "地铁",
  notProvidedText: "官方数据中未提供",
  evidenceLabel: "依据",
  evidenceSourceText: {
    TEXT: "来自视频文字",
    THUMBNAIL: "来自缩略图上的文字",
  },
  openInMapsLabel: "在地图中打开",

  matchDecisionTitle: "AI 如何判断",
  retrievalModeText: {
    HYBRID: "语义搜索 + 关键词搜索",
    KEYWORD_ONLY: "仅关键词搜索",
  },
  candidateSourceText: {
    VECTOR: "语义",
    KEYWORD: "关键词",
    BOTH: "语义 + 关键词",
  },
  candidateChosenBadge: "已选中",
  judgeSteps: judgeStepMessagesChineseSimplified,
  similarityLabel: "相似度",
  noSimilarityText: "关键词匹配",
  noCandidateChosenText: "没有候选被判定为同一个地点。",

  modelOutputButton: "查看模型返回的 JSON",
  modelOutputTitle: "模型返回的内容",
  modelOutputDescription:
    "这是两个 AI 步骤经过验证的结构化输出。本页其余内容均来自由代码获取的官方数据。",
  extractionOutputLabel: "步骤 2 · 地点提取",
  matchJudgementOutputLabel: "步骤 4 · 匹配判断",
  copyLabel: "复制",
  copiedLabel: "已复制",
  closeLabel: "关闭",

  shareButton: "分享",
  shareQrButton: "二维码",
  shareModalTitle: "分享这个结果",
  shareModalDescription:
    "拿到链接的人都能看到这些地点卡片。粘贴的文案不会被保存。",
  copyLinkLabel: "复制链接",
  linkCopiedLabel: "链接已复制",
  qrCodeLabel: "此结果的二维码",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "短视频里的首尔地点"
      : `${placeNames.slice(0, 3).join("、")} · 短视频里的首尔地点`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "分享的结果"
      : `分享的结果 · 保存于 ${savedAtText} KST`,
  tryYourOwnVideoButton: "试试你自己的视频",
  sharedResultLoadingText: "正在加载分享的结果",
  sharedResultMissingTitle: "无法查看这个分享的结果",
  sharedResultMissingDescription: "链接可能有误，或者结果已过期。",
  confidenceLabel: "可信度",
  confidenceLevelText: { high: "高", mid: "中", low: "低" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "zh-CN"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "zh-CN"),
  availableLanguagesLabel: "官方页面支持的语言",
  missingLanguagesLabel: "暂不支持的语言",
  formatSourceFetchedAt: (dateTimeText) =>
    `官方数据截至 ${dateTimeText} KST`,

  realtimeNowLabel: "此刻",
  formatNearArea: (areaName, distanceText) =>
    `测量点：${areaName}，距离 ${distanceText}`,
  formatMeasuredAt: (clockTimeText) => `截至 ${clockTimeText} KST`,
  forecastLabel: "接下来几小时",
  noLiveDataTitle: "暂无实时人流数据",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "实时数据仅提供给已核实的地点。",
    OUT_OF_COVERAGE: "该地点 1 公里内没有首尔实时监测区域。",
    KEY_NOT_CONFIGURED: "实时人流数据尚未接入。",
    FETCH_FAILED: "首尔实时城市数据服务没有响应。",
  },
  congestionLevelText: {
    여유: "宽松",
    보통: "一般",
    "약간 붐빔": "略拥挤",
    붐빔: "拥挤",
  },

  pipelineTitle: "实时处理流程",
  pipelineDescription:
    "这是服务器针对本次请求的实测结果。AI 只负责读取文字，所有搜索和 API 调用都由代码完成。",
  formatTotalElapsed: (elapsedText) => `共 ${elapsedText}`,

  routeSectionTitle: "路线",
  openRouteInGoogleMapsLabel: "在 Google 地图中打开路线",
  mapUnavailableText: "地图无法加载。下方的站点仍按顺序排列。",
  routeDescription:
    "已核实的地点按“下一站最近”排序，并按顺序为每一站推荐游览时间：每站至少间隔一小时，并从接下来人少的时段中挑选。",
  routeDescriptionWithoutLiveData:
    "已核实的地点按“下一站最近”排序。推荐游览时间需要实时人流数据，目前尚未接入。",
  routeDescriptionWithoutForecast:
    "已核实的地点按“下一站最近”排序。这些地点没有人流预测，因此不推荐游览时间。",
  makeRouteButton: "生成路线",
  routeNeedsTwoPlaces: "生成路线至少需要 2 个已核实的地点。",
  formatRouteTotalDistance: (distanceText) => `共 ${distanceText}`,
  routeStartLabel: "起点",
  formatDistanceFromPrevious: (distanceText) => `距上一站 ${distanceText}`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `建议游览时间 ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `建议游览时间 次日 ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "暂无推荐游览时间",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY: "仅依据人流预测。请另行确认各地点的营业时间。",
    SAMPLE_CROWD_FORECAST_ONLY:
      "仅依据示例人流数值，并非实时测量。请另行确认各地点的营业时间。",
  },
  mapLabel: "地点地图",

  notFoundTitle: "该页面不存在",
  notFoundDescription: "地址可能输错了，或者页面已被移动。",
  notFoundHomeButton: "返回查找地点",

  errorTitle: "未能完成这次请求",
  retryLabel: "重试",
  errorTextByCode: {
    INVALID_INPUT: "无法使用这个输入。请检查链接，或粘贴文案。",
    ANALYSIS_LIMIT_REACHED: "新视频的分析次数已达上限，请稍后再试。",
    RATE_LIMITED: "请求过于频繁，请一分钟后再试。",
    LLM_NOT_CONFIGURED: "分析引擎暂时不可用，请稍后再试。",
    LLM_FAILED: "分析模型未能给出回答，请重试。",
    NOT_FOUND: "这次分析已不存在，请重新运行。",
    INTERNAL_ERROR: "服务器发生了意外错误。",
    NETWORK_ERROR: "无法连接到服务器，请检查网络。",
    UNEXPECTED_RESPONSE: "服务返回了意外的结果，请稍后再试。",
  },
  unknownErrorText: "发生了意外错误。",

  footerText:
    "官方地点数据：首尔旅游财团（Visit Seoul 数据及其 MCP）、韩国旅游发展局与首尔开放数据。实时人流数据：首尔实时城市数据。",
  footerTagline: "把视频里的首尔，变成真实可去的地方。",
  footerServiceHeading: "服务",
  footerHomeLabel: "首页",
  footerPrivacyLabel: "隐私政策",
  footerSourcesHeading: "数据来源",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "韩国旅游发展局",
  footerSourceSeoulOpenData: "首尔开放数据广场",
};
