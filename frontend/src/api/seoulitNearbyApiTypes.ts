/**
 * 주변 정보 응답 형태 (GET /api/places/nearby)
 */

// 시설 종류마다 일부만 채움
export interface FacilityAttributes {
  lines: string[];
  stopNumber: string | null;
  availableBikes: number | null;
  totalRacks: number | null;
  isFree: boolean | null;
  accessible: boolean | null;
  indoor: boolean | null;
  placement: string | null;
  level: string | null;
}

// 장소 주변 정보 (실패한 묶음은 빈 목록)
export interface NearbyInfo {
  facilities: Array<{
    type: "subway" | "bus" | "bike" | "toilet" | "touristInformation";
    name: string;
    // 화면 언어로 번역한 이름 "번역 (한국어 이름)" (없으면 name 사용)
    displayName?: string | null;
    walkMinutes: number;
    distanceMeters: number;
    address?: string | null;
    phone?: string | null;
    openingHours?: string | null;
    attributes?: FacilityAttributes;
    // 데이터 서버 원본
    raw?: unknown;
  }>;
  restaurants: NearbyPlace[];
  events: NearbyPlace[];
  attractions: NearbyPlace[];
  programs: NearbyPlace[];
}

// 주변 장소 1곳의 추가 정보 (GET /api/places/nearby-detail)
export interface NearbyDetail {
  summary: string | null;
  closedDays: string | null;
  phone: string | null;
  audience: string | null;
  reservationStatus: string | null;
  subway: Array<{ name: string; lines: string[]; distanceMeters: number; walkMinutes: number }>;
  accessibility: Record<string, string | null> | null;
  // 장소 기본 값 (조회 실패·없는 장소면 null): 상세 페이지와 좋아요 카드 사진
  place: NearbyBasicPlace | null;
  // AI 번역한 값이 하나라도 있는지 ("AI 번역" 표시)
  isTranslated?: boolean;
  raw?: unknown;
}

// 상세 조회가 주는 장소 기본 값 (없는 값은 null, 사진은 https 주소)
export interface NearbyBasicPlace {
  title: string;
  imageUrl: string | null;
  address: string | null;
  // 행사·프로그램이 열리는 곳 이름
  venue: string | null;
  // 표시용 분류명 (모르는 분류는 null)
  // 큰 분류: restaurant, event, program, attraction 등
  categoryCode: string | null;
  categoryName: string | null;
  isFree: boolean | null;
  source: string | null;
  homepage: string | null;
  startsOn: string | null;
  endsOn: string | null;
  priceText: string | null;
  openingHours: string | null;
  latitude: number | null;
  longitude: number | null;
  openStatus: { state: "open" | "break" | "closed"; opensAt: string | null; closesAt: string | null } | null;
}

export interface NearbyPlace {
  id?: string | null;
  // 원본 분류명(한국어)과 무료 여부 (없으면 null)
  subcategory?: string | null;
  isFree?: boolean | null;
  title: string;
  address: string | null;
  // 행사·프로그램이 열리는 곳 이름
  venue: string | null;
  walkMinutes: number | null;
  // 출처가 준 사진 주소 (없으면 null)
  imageUrl?: string | null;
  // 상세 창 값 (없으면 null)
  source?: string | null;
  homepage?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  priceText?: string | null;
  openingHours?: string | null;
  summary?: string | null;
  // 데이터 서버 원본
  raw?: unknown;
}
