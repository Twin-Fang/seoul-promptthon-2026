// 공공데이터 카드 12종의 식별자 (순서와 아이콘은 features/home/publicDataSources.ts)
export type PublicDataSourceId =
  | "seoulTransit"
  | "tourApi"
  | "cityData"
  | "weather"
  | "airKorea"
  | "culturalEvents"
  | "publicReservation"
  | "smallBusiness"
  | "restaurantLicense"
  | "heritage"
  | "barrierFree"
  | "touristInformation";

export type TagTone = "teal" | "orange" | "purple" | "pink";

/**
 * 홈 화면 문구 형태 (en, ko 가 같은 키를 채움)
 */
export interface LandingMessages {
  // 사진 위 두 줄 제목과 설명 한 문장
  heroTitleLines: [string, string];
  heroLead: string;
  heroSlideLabel: string;

  // 검색창 한 칸 (링크 또는 설명)
  searchLabel: string;
  searchPlaceholder: string;
  searchButton: string;
  unsupportedLinkError: string;

  // 추천 입력: query 가 null 이면 예시 영상(또는 예시 글)
  inspirationTitle: string;
  inspirations: Array<{ label: string; query: string | null }>;

  // 찾는 방법 2가지: 제목은 로고 앞뒤 글
  methodsTitle: { beforeLogo: string; afterLogo: string };
  linkMethod: {
    badge: string;
    description: string;
    copyChip: string;
    // 시연 애니메이션: 찾는 중 문구와 찾아낸 장소 예시
    searchingLabel: string;
    foundPlaces: string[];
  };
  keywordMethod: {
    badge: string;
    description: string;
    suggestions: Array<{ label: string; tone: TagTone }>;
  };

  // 공공데이터 구역
  publicDataTitle: string;
  publicDataLead: string;
  publicDataItems: Record<PublicDataSourceId, { name: string; description: string }>;

  // 바닥글
  footerQrCaption: string;
  footerQrLabel: string;
}
