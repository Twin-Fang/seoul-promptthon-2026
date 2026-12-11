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
}

export interface NearbyPlace {
  title: string;
  address: string | null;
  walkMinutes: number | null;
}
