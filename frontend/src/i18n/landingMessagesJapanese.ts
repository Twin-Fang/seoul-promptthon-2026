import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 일본어 */
export const landingMessagesJapanese: LandingMessages = {
  heroTitleLines: ["ショートで見たソウルの場所、", "どこなのか探します"],
  heroLead:
    "リンクや説明を入力すると、SEOULITが集めたショートと公式データからソウルの似た場所を探します。",
  heroSlideLabel: "背景写真",

  searchLabel: "ショートのリンクまたは場所の説明",
  searchPlaceholder: "youtube.com/shorts/ のリンクか場所の説明を入力",
  searchButton: "分析する",
  unsupportedLinkError: "読み取れるのはYouTubeのリンクだけです。場所を文章で入力してもOKです。",

  inspirationTitle: "ヒントがほしいときは？",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "広蔵市場", query: "広蔵市場" },
    { label: "安国駅近くの韓屋カフェ", query: "安国駅近くの韓屋カフェ" },
  ],

  methodsTitle: { beforeLogo: "", afterLogo: "でスピーディに場所探し" },
  linkMethod: {
    badge: "ショートのリンクで",
    description: "ショートのリンクを貼るだけで\n動画の中の場所を探します",
    copyChip: "コピー",
  },
  keywordMethod: {
    badge: "名前や説明で",
    description: "広蔵市場、聖水洞のカフェなど\n名前や説明を入力すると似た場所を\nご案内します",
    suggestions: [
      { label: "安国の韓屋カフェ", tone: "teal" },
      { label: "景福宮グルメ", tone: "orange" },
      { label: "ポップアップ", tone: "purple" },
      { label: "クリスマスマーケット", tone: "pink" },
      { label: "明洞聖堂", tone: "teal" },
      { label: "聖水洞カフェ", tone: "orange" },
      { label: "夜景スポット", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "梨泰院のバー", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `公共データ${sourceCount}種類を合わせて確認します`,
  publicDataLead: "その場所が実在するか、今行くのに向いているかを公式データで確認できます",
  publicDataItems: {
    seoulTransit: { name: "ソウル市の交通データ", description: "地下鉄・バス・タルンイ・駐車場" },
    tourApi: { name: "韓国観光公社 TourAPI", description: "多言語の観光情報、周辺の観光地" },
    cityData: { name: "ソウル市リアルタイム都市データ", description: "混雑度、天気、大気質" },
    culturalEvents: { name: "ソウル市の文化行事", description: "周辺のお祭り・公演" },
    publicReservation: { name: "ソウル公共サービス予約", description: "体験プログラム" },
    visitSeoul: { name: "ソウル観光財団 Visit Seoul", description: "ソウルの観光名所と公式の場所情報" },
    publicToilets: { name: "ソウル市の公衆トイレ", description: "周辺の公衆トイレの場所" },
    restaurantLicense: { name: "飲食店の許認可", description: "営業状況" },
  },

  footerQrCaption: "スマートフォンでこのページを開く",
  footerQrLabel: "このサイトのQRコード",
};
