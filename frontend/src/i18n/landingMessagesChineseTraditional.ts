import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 중국어 번체 (대만 어휘) */
export const landingMessagesChineseTraditional: LandingMessages = {
  heroTitleLines: ["短影音裡的首爾景點，", "幫你找出是哪裡"],
  heroLead:
    "輸入連結或文字描述，SEOULIT 會從蒐集的短影音與官方資料中，找出首爾相似的地點。",
  heroSlideLabel: "背景照片",

  searchLabel: "短影音連結或地點描述",
  searchPlaceholder: "輸入 youtube.com/shorts/ 連結或地點描述",
  searchButton: "開始分析",
  unsupportedLinkError: "目前只能讀取 YouTube 連結。也可以用文字描述地點。",

  inspirationTitle: "想找點靈感嗎？",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "廣藏市場", query: "廣藏市場" },
    { label: "安國站附近的韓屋咖啡廳", query: "安國站附近的韓屋咖啡廳" },
  ],

  methodsTitle: { beforeLogo: "", afterLogo: " 幫你快速找到地點" },
  linkMethod: {
    badge: "用短影音連結",
    description: "只要貼上短影音連結\n就能找出影片裡的地點",
    copyChip: "複製",
  },
  keywordMethod: {
    badge: "用名稱或描述",
    description: "輸入廣藏市場、聖水洞咖啡廳這類\n名稱或描述，就能為你推薦\n相似的地點",
    suggestions: [
      { label: "安國韓屋咖啡廳", tone: "teal" },
      { label: "景福宮美食", tone: "orange" },
      { label: "快閃店", tone: "purple" },
      { label: "聖誕市集", tone: "pink" },
      { label: "明洞聖堂", tone: "teal" },
      { label: "聖水洞咖啡廳", tone: "orange" },
      { label: "夜景景點", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "梨泰院酒吧", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `同時比對 ${sourceCount} 種公開資料`,
  publicDataLead: "用官方資料確認地點是否真實存在、現在去適不適合",
  publicDataItems: {
    seoulTransit: { name: "首爾市交通資料", description: "捷運、公車、公共自行車、停車場" },
    tourApi: { name: "韓國觀光公社 TourAPI", description: "多語言旅遊資訊、周邊景點" },
    cityData: { name: "首爾市即時城市資料", description: "擁擠程度、天氣、空氣品質" },
    culturalEvents: { name: "首爾市文化活動", description: "周邊的慶典與表演" },
    publicReservation: { name: "首爾公共服務預約", description: "體驗活動" },
    visitSeoul: { name: "首爾觀光財團 Visit Seoul", description: "首爾旅遊景點與官方地點資訊" },
    publicToilets: { name: "首爾市公共廁所", description: "周邊公共廁所的位置" },
    restaurantLicense: { name: "餐廳營業許可", description: "營業狀態" },
  },

  footerQrCaption: "用手機開啟此頁面",
  footerQrLabel: "本網站的 QR Code",
};
