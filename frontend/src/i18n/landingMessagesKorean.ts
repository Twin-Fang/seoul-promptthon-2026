import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 한국어 (Figma 60:16) */
export const landingMessagesKorean: LandingMessages = {
  heroTitleLines: ["쇼츠에서 본 서울,", "어디인지 찾아드려요"],
  heroLead:
    "링크와 글을 입력하면 SEOULIT이 모은 쇼츠와 공식 데이터에서 서울의 비슷한 장소를 찾아요",
  heroSlideLabel: "배경 사진",

  searchLabel: "쇼츠 링크 또는 장소 설명",
  searchPlaceholder: "youtube.com/shorts/ 링크 또는 장소 설명을 입력하세요",
  searchButton: "분석 시작",
  unsupportedLinkError: "YouTube 링크만 읽을 수 있어요. 아니면 장소를 글로 적어 주세요.",

  inspirationTitle: "Need some inspirations?",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "광장시장", query: "광장시장" },
    { label: "안국역 근처 한옥 카페", query: "안국역 근처 한옥 카페" },
  ],

  methodsTitle: { beforeLogo: "", afterLogo: "으로 빠르게 장소를 찾아요" },
  linkMethod: {
    badge: "쇼츠 링크로",
    description: "쇼츠 링크만 첨부하면\n영상 속 장소를 찾아드려요",
    copyChip: "복사",
    searchingLabel: "영상 속 장소를 찾는 중",
    foundPlaces: ["광장시장", "경복궁", "익선동 한옥거리"],
  },
  keywordMethod: {
    badge: "이름이나 설명으로",
    description: "광장시장, 성수동 카페처럼\n이름이나 설명을 입력하면 비슷한 장소를 알려드려요",
    suggestions: [
      { label: "안국 근처 한옥 카페", tone: "teal" },
      { label: "경복궁 맛집", tone: "orange" },
      { label: "팝업", tone: "purple" },
      { label: "크리스마스 마켓", tone: "pink" },
      { label: "명동성당", tone: "teal" },
      { label: "성수동 카페", tone: "orange" },
      { label: "야경 명소", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "이태원 바", tone: "teal" },
    ],
  },

  publicDataTitle: "공공데이터 12종을 함께 확인해요",
  publicDataLead: "장소가 실제로 있는지, 지금 가기 좋은지 공식 데이터로 볼 수 있어요",
  publicDataItems: {
    seoulTransit: { name: "서울시 교통 데이터", description: "지하철•버스•따릉이" },
    tourApi: { name: "한국관광공사 TourAPI", description: "다국어 관광 정보, 주변 관광지" },
    cityData: { name: "서울시 실시간 도시 데이터", description: "혼잡도, 날씨, 따릉이" },
    weather: { name: "기상청 단기예보", description: "눈•비 예보" },
    airKorea: { name: "에어코리아", description: "미세먼지" },
    culturalEvents: { name: "서울시 문화행사", description: "주변 축제•공연" },
    publicReservation: { name: "서울 공공서비스 예약", description: "체험 프로그램" },
    smallBusiness: { name: "소상공인 상가정보", description: "가게 실재 확인" },
    restaurantLicense: { name: "음식점 인허가", description: "영업 상태" },
    heritage: { name: "국가유산청", description: "문화유산 정보" },
    barrierFree: { name: "무장애 관련정보", description: "휠체어•유모차 이동" },
    touristInformation: { name: "전국 관광안내소", description: "외국어 안내소" },
  },

  footerQrCaption: "휴대폰에서 이 페이지 열기",
  footerQrLabel: "이 사이트의 QR 코드",
};
