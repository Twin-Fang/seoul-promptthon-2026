/**
 * 주변 정보 응답 형태 (GET /api/places/nearby)
 */

// 장소 주변 정보 (실패한 묶음은 빈 목록)
export interface NearbyInfo {
  facilities: Array<{
    type: "subway" | "bus" | "bike" | "toilet" | "touristInformation";
    name: string;
    walkMinutes: number;
    distanceMeters: number;
  }>;
  restaurants: NearbyPlace[];
  events: NearbyPlace[];
  attractions: NearbyPlace[];
  programs: NearbyPlace[];
}

export interface NearbyPlace {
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
}
