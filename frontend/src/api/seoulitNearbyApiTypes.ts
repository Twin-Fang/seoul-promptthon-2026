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
  // 상세 조회가 사진을 주면 좋아요 카드가 사용 (현재 응답에는 없을 수 있음)
  imageUrl?: string | null;
  summary: string | null;
  closedDays: string | null;
  phone: string | null;
  audience: string | null;
  reservationStatus: string | null;
  subway: Array<{ name: string; lines: string[]; distanceMeters: number; walkMinutes: number }>;
  accessibility: Record<string, string | null> | null;
  raw?: unknown;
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
