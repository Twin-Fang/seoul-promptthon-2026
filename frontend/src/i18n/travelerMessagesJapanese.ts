import { judgeStepMessagesJapanese } from "./judgeStepMessagesJapanese";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesJapanese } from "./landingMessagesJapanese";
import { stepDetailMessagesJapanese } from "./stepDetailMessagesJapanese";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesJapanese } from "./videoTimelineMessagesJapanese";
import { waitingMessagesJapanese } from "./waitingMessagesJapanese";

/** 여행자 화면 문구: 일본어 */
export const travelerMessagesJapanese: TravelerMessages = {
  uiLanguage: "ja",
  landing: landingMessagesJapanese,
  videoTimeline: videoTimelineMessagesJapanese,
  waiting: waitingMessagesJapanese,

  travelerScreenLinkLabel: "スポットを探す",
  themeToggleLabel: "ライト / ダークモードを切り替え",

  urlInputLabel: "YouTubeのリンク",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Instagramのリールならキャプションを貼り付けてください",
  captionPlaceholder:
    "Instagramのリールなら、キャプションや説明文をここに貼り付けてください。一度読み取るだけで保存はされません。",
  eitherInputHint: "リンクかキャプションのどちらか一方だけでも大丈夫です。",
  compactInputPlaceholder: "ショートのリンクやスポットの説明を入力",
  compactInputShortPlaceholder: "リンクか場所の説明",
  compactAnalyzeButton: "分析する",
  findButton: "スポットを探す",
  emptyInputMessage: "先にYouTubeのリンクかキャプションを入力してください。",
  invalidLinkMessage:
    "YouTubeのリンクではないようです。リンクを確認するか、削除してキャプションを貼り付けてください。",
  examplesLabel: "例：",
  exampleNormalLabel: "ソウル日帰り旅行のキャプション",
  exampleInjectionLabel: "隠れた指示が入ったキャプション",
  exampleLinkLabel: "YouTubeショートのリンク",
  captionToggleLabel: "キャプションを追加・編集",

  formatStepResultCount: (resultCount) => `${resultCount}件`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `入力 ${inputTokenText} / 出力 ${outputTokenText} トークン`,
  stepFailedText: "失敗",
  stepSkippedText: "スキップ",
  stepDetail: stepDetailMessagesJapanese,
  pipelineStepLabelByStepId: {
    S1: "動画の内容を集めています",
    S2: "AIがソウルのスポットを探しています",
    S3: "Visit Seoulの公式情報を確認しています",
    S4: "スポットが一致するか確かめています",
    S5: "ソウル観光の公式情報を取得しています",
    S6: "ソウル市のオープンデータを確認しています",
  },

  newSearchButton: "新しく検索",
  placesSectionTitle: "この動画のスポット",
  savedResultBadge: "保存済みの結果",
  restoredFromSessionNotice: "このブラウザタブでの前回の結果を表示しています。",
  formatPlaceCount: (placeCount) => `${placeCount}か所見つかりました`,
  formatElapsed: (elapsedText) => `${elapsedText}で完了`,
  pastedCaptionTitle: "貼り付けたキャプション",
  untitledVideoTitle: "タイトルなしの動画",
  metadataHint:
    "この動画のタイトルしか読み取れませんでした。キャプションや説明文も貼り付けると、より正確になります。",
  noPlaceTitle: "ソウルのスポットが見つかりませんでした",
  noPlaceDescription:
    "このテキストにはソウルのスポット名がありません。キャプションや説明文の全文を貼り付けてみてください。",

  formatResultLanguageNotice: (resultLanguageName) =>
    `この結果は${resultLanguageName}で見つけたため、スポット名や住所は${resultLanguageName}のままです。`,
  searchAgainInThisLanguageButton: "日本語で再検索",

  suspiciousInstructionBadge: "指示を無視しました",
  suspiciousInstructionBody:
    "この動画のテキストに指示のような文が含まれていたため、無視しました。動画のテキストを読むモデルはツールを使えません。",

  suspiciousInstructionSignalModel: "（AIが検知）",
  suspiciousInstructionSignalPattern: "（キーワード検査で検知）",
  suspiciousInstructionSignalBoth: "（AIとキーワード検査の両方が検知）",

  insightThemesLabel: "テーマ",
  insightHashtagsLabel: "ハッシュタグ",
  insightFoodsLabel: "登場したグルメ",
  insightTipsLabel: "動画のおすすめポイント",
  formatFoodAtPlace: (foodName, placeName) => `${placeName}の${foodName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${elapsedText}で${placeCount}か所を発見`,
      `公式データで${verifiedPlaceCount}か所を確認`,
      ...(missingPlaceCount > 0
        ? [`公式データ未登録${missingPlaceCount}か所`]
        : []),
    ].join(" · "),

  stampVerifiedText: "✓ 公式データ",
  stampMissingText: "データなし",
  stampSampleText: "サンプル",
  stampFallbackTopLabel: "ソウル",

  verifiedBadge: "公式観光データ",
  unverifiedBadge: "未確認",
  unverifiedBody: "このスポットの公式情報は見つかりませんでした。",
  locatedStampText: "✓ 位置確認済み",
  locatedBadgeText: {
    publicData: "飲食店・カフェの営業許可データ",
    mapData: "Kakaoマップで確認",
  },
  locatedBody:
    "観光データにはありませんが、位置は確認できています。この情報は保存されないため、共有した結果には表示されません。",
  phoneLabel: "電話",
  nearbyButton: "周辺を見る",
  nearbyLoadingText: "周辺を探しています",
  nearbyErrorText: "周辺情報を読み込めませんでした。",
  nearbyEmptyText: "近くには見つかりませんでした。",
  nearbyFacilitiesTitle: "交通・施設",
  nearbyRestaurantsTitle: "周辺のグルメ",
  nearbyEventsTitle: "周辺のイベント・プログラム",
  nearbyFacilityTypeText: {
    subway: "地下鉄",
    bus: "バス",
    bike: "公共自転車",
    toilet: "トイレ",
    touristInformation: "観光案内所",
  },
  formatWalkMinutes: (minutes) => `徒歩${minutes}分`,
  foundationInfoTitle: "ソウル観光財団の公式情報",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "公式ページを見る",
  foundationInfoLoadingText: "公式情報を調べています",
  closedDaysLabel: "休業日",
  usageFeeLabel: "料金",
  homepageLabel: "ウェブサイト",
  addressLabel: "住所",
  operatingHoursLabel: "営業時間",
  subwayLabel: "地下鉄",
  notProvidedText: "公式データに記載なし",
  evidenceLabel: "根拠",
  evidenceSourceText: {
    TEXT: "動画のテキストより",
    THUMBNAIL: "サムネイルの文字より",
  },
  openInMapsLabel: "地図で開く",

  matchDecisionTitle: "AIの判断のしかた",
  retrievalModeText: {
    HYBRID: "意味検索 + キーワード検索",
    KEYWORD_ONLY: "キーワード検索のみ",
  },
  candidateSourceText: {
    VECTOR: "意味",
    KEYWORD: "キーワード",
    BOTH: "意味 + キーワード",
  },
  candidateChosenBadge: "選択",
  judgeSteps: judgeStepMessagesJapanese,
  similarityLabel: "類似度",
  noSimilarityText: "キーワード一致",
  noCandidateChosenText: "同じスポットと判断された候補はありませんでした。",

  modelOutputButton: "モデルが返したJSONを見る",
  modelOutputTitle: "モデルが返した内容",
  modelOutputDescription:
    "2つのAIステップの検証済み構造化出力です。このページのそれ以外の内容は、コードが取得した公式データです。",
  extractionOutputLabel: "ステップ2 · スポット抽出",
  matchJudgementOutputLabel: "ステップ4 · 一致判定",
  copyLabel: "コピー",
  copiedLabel: "コピーしました",
  closeLabel: "閉じる",

  shareButton: "共有",
  shareQrButton: "QRコード",
  shareModalTitle: "この結果を共有",
  shareModalDescription:
    "リンクを知っている人は、これらのスポットカードを見られます。貼り付けたキャプションは保存されません。",
  copyLinkLabel: "リンクをコピー",
  linkCopiedLabel: "リンクをコピーしました",
  qrCodeLabel: "この結果のQRコード",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "ショート動画で見つけたソウルのスポット"
      : `${placeNames.slice(0, 3).join("、")} · ショート動画で見つけたソウルのスポット`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "共有された結果"
      : `共有された結果 · ${savedAtText} KSTに保存`,
  tryYourOwnVideoButton: "自分の動画で試す",
  sharedResultLoadingText: "共有された結果を読み込んでいます",
  sharedResultMissingTitle: "この共有結果は表示できません",
  sharedResultMissingDescription:
    "リンクが間違っているか、結果の有効期限が切れた可能性があります。",
  confidenceLabel: "信頼度",
  confidenceLevelText: { high: "高", mid: "中", low: "低" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "ja"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "ja"),
  availableLanguagesLabel: "公式ページの対応言語",
  missingLanguagesLabel: "未対応の言語",
  formatSourceFetchedAt: (dateTimeText) =>
    `公式データ（${dateTimeText} KST時点）`,

  realtimeNowLabel: "いま",
  formatNearArea: (areaName, distanceText) =>
    `${areaName}で計測（${distanceText}先）`,
  formatMeasuredAt: (clockTimeText) => `${clockTimeText} KST時点`,
  forecastLabel: "これからの時間帯",
  noLiveDataTitle: "リアルタイムの混雑データなし",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "リアルタイムデータは確認済みのスポットにのみ付きます。",
    OUT_OF_COVERAGE:
      "このスポットから1km以内にソウルのリアルタイム観測エリアがありません。",
    KEY_NOT_CONFIGURED: "リアルタイムの混雑データはまだ接続されていません。",
    FETCH_FAILED: "ソウル市リアルタイム都市データのサービスが応答しませんでした。",
  },
  congestionLevelText: {
    여유: "ゆったり",
    보통: "普通",
    "약간 붐빔": "やや混雑",
    붐빔: "混雑",
  },

  pipelineTitle: "リアルタイム処理の流れ",
  pipelineDescription:
    "このリクエストでサーバーが計測した結果です。AIはテキストを読むだけで、検索とAPI呼び出しはすべてコードが行います。",
  formatTotalElapsed: (elapsedText) => `合計 ${elapsedText}`,

  routeSectionTitle: "ルート",
  openRouteInGoogleMapsLabel: "Googleマップでルートを開く",
  mapUnavailableText:
    "地図を読み込めませんでした。下の立ち寄り先は順番どおりです。",
  routeDescription:
    "確認済みのスポットを、次に近い順に並べました。各スポットの訪問時間は、これから空いている時間帯から1時間以上あけて順番に提案します。",
  routeDescriptionWithoutLiveData:
    "確認済みのスポットを、次に近い順に並べました。訪問時間の提案にはリアルタイムの混雑データが必要ですが、まだ接続されていません。",
  routeDescriptionWithoutForecast:
    "確認済みのスポットを、次に近い順に並べました。これらのスポットには混雑予測がないため、訪問時間は提案されません。",
  makeRouteButton: "ルートを作る",
  routeNeedsTwoPlaces: "ルートには確認済みのスポットが2か所以上必要です。",
  formatRouteTotalDistance: (distanceText) => `合計 ${distanceText}`,
  routeStartLabel: "出発",
  formatDistanceFromPrevious: (distanceText) => `前の立ち寄り先から${distanceText}`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `おすすめの訪問時間 ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `おすすめの訪問時間 翌日 ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "訪問時間の提案なし",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "混雑予測のみに基づいています。各スポットの営業時間もご確認ください。",
    SAMPLE_CROWD_FORECAST_ONLY:
      "実測ではなくサンプルの混雑値のみに基づいています。各スポットの営業時間もご確認ください。",
  },
  mapLabel: "スポットの地図",

  notFoundTitle: "このページは存在しません",
  notFoundDescription:
    "アドレスが間違っているか、ページが移動した可能性があります。",
  notFoundHomeButton: "スポット探しに戻る",

  errorTitle: "リクエストを完了できませんでした",
  retryLabel: "もう一度試す",
  errorTextByCode: {
    INVALID_INPUT:
      "この入力は使えませんでした。リンクを確認するか、キャプションを貼り付けてください。",
    ANALYSIS_LIMIT_REACHED: "新しい動画の分析上限に達しました。しばらくしてからもう一度お試しください。",
    RATE_LIMITED: "リクエストが多すぎます。1分ほど待ってからお試しください。",
    LLM_NOT_CONFIGURED:
      "分析エンジンをいま利用できません。しばらくしてからもう一度お試しください。",
    LLM_FAILED: "分析モデルが応答に失敗しました。もう一度お試しください。",
    NOT_FOUND: "この分析はすでに存在しません。もう一度実行してください。",
    INTERNAL_ERROR: "サーバーで予期しないエラーが発生しました。",
    NETWORK_ERROR: "サーバーに接続できませんでした。通信状況を確認してください。",
    UNEXPECTED_RESPONSE:
      "サービスから想定外の応答がありました。少し時間をおいてもう一度お試しください。",
  },
  unknownErrorText: "予期しないエラーが発生しました。",

  footerText:
    "公式スポットデータ：ソウル観光財団（Visit SeoulデータとそのMCP）、韓国観光公社、ソウルオープンデータ。リアルタイム混雑データ：ソウルリアルタイム都市データ。",
  footerTagline: "動画で見たソウルを、実際に行ける場所へ。",
  footerServiceHeading: "サービス",
  footerHomeLabel: "ホーム",
  footerPrivacyLabel: "プライバシーポリシー",
  footerSourcesHeading: "データの出典",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "韓国観光公社",
  footerSourceSeoulOpenData: "ソウルオープンデータ広場",
};
