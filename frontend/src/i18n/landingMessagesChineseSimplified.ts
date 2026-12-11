import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 중국어 간체 */
export const landingMessagesChineseSimplified: LandingMessages = {
  heroTitleLines: ["短视频里的首尔地点，", "帮你找出是哪里"],
  heroLead:
    "输入链接或文字描述，SEOULIT 会从收集的短视频和官方数据中，找出首尔相似的地点。",
  heroSlideLabel: "背景照片",

  searchLabel: "短视频链接或地点描述",
  searchPlaceholder: "输入 youtube.com/shorts/ 链接或地点描述",
  searchButton: "开始分析",
  unsupportedLinkError: "目前只能读取 YouTube 链接。也可以用文字描述地点。",

  inspirationTitle: "想找点灵感？",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "广藏市场", query: "广藏市场" },
    { label: "安国站附近的韩屋咖啡馆", query: "安国站附近的韩屋咖啡馆" },
  ],

  methodsTitle: { beforeLogo: "", afterLogo: " 帮你快速找到地点" },
  linkMethod: {
    badge: "用短视频链接",
    description: "只需附上短视频链接\n就能找出视频里的地点",
    copyChip: "复制",
  },
  keywordMethod: {
    badge: "用名称或描述",
    description: "输入广藏市场、圣水洞咖啡馆这样的\n名称或描述，就能为你推荐\n相似的地点",
    suggestions: [
      { label: "安国韩屋咖啡馆", tone: "teal" },
      { label: "景福宫美食", tone: "orange" },
      { label: "快闪店", tone: "purple" },
      { label: "圣诞市集", tone: "pink" },
      { label: "明洞圣堂", tone: "teal" },
      { label: "圣水洞咖啡馆", tone: "orange" },
      { label: "夜景景点", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "梨泰院酒吧", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `同时核对 ${sourceCount} 种公共数据`,
  publicDataLead: "用官方数据确认地点是否真实存在、现在去合不合适",
  publicDataItems: {
    seoulTransit: { name: "首尔市交通数据", description: "地铁、公交、共享单车、停车场" },
    tourApi: { name: "韩国观光公社 TourAPI", description: "多语言旅游信息、周边景点" },
    cityData: { name: "首尔市实时城市数据", description: "拥挤度、天气、空气质量" },
    culturalEvents: { name: "首尔市文化活动", description: "周边的庆典与演出" },
    publicReservation: { name: "首尔公共服务预约", description: "体验项目" },
    visitSeoul: { name: "首尔观光财团 Visit Seoul", description: "首尔旅游景点与官方地点信息" },
    publicToilets: { name: "首尔市公共厕所", description: "周边公共厕所的位置" },
    restaurantLicense: { name: "餐厅许可信息", description: "营业状态" },
  },

  footerQrCaption: "用手机打开此页面",
  footerQrLabel: "本网站的二维码",
};
