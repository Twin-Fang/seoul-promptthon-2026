/**
 * 실시간 정보 응답 형태 (GET /api/places/city-now, /transit): 서울시가 준 글자 그대로
 * status 가 ok 가 아니면 다른 필드는 없을 수 있음
 */
export type LiveStatus = "ok" | "notFound" | "unavailable";

export interface CityNow {
  status: LiveStatus;
  areaName?: string | null;
  distanceMeters?: number | null;
  crowd?: {
    level: string;
    message: string | null;
    measuredAt: string | null;
    forecasts: Array<{ time: string; level: string }>;
  } | null;
  weather?: {
    observedAt: string | null;
    temperature: string | null;
    precipitationMessage: string | null;
    sunset?: string | null;
  } | null;
  air?: {
    grade: string | null;
    pm25: string | null;
    measuredAt: string | null;
    station: string | null;
  } | null;
  events?: Array<{ name: string; period: string | null; place: string | null; url: string | null }>;
}

export interface Transit {
  status: LiveStatus;
  subwayArrivals?: Array<{ station: string; line: string | null; direction: string | null; message: string | null }>;
  busStops?: Array<{
    name: string;
    distanceMeters: number;
    arrivals: Array<{ route: string; firstArrival: string | null; routeType?: string | null }>;
  }>;
  parkingLots?: Array<{
    name: string;
    capacity: number | null;
    parkedCount: number | null;
    distanceMeters?: number | null;
    walkMinutes?: number | null;
    feeText?: string | null;
  }>;
  bikeStations?: Array<{ name: string; distanceMeters: number; availableBikes: number | null; totalRacks?: number | null }>;
}

/** 영업 상태 (GET /api/places/open-status): openStatus 가 null 이면 모름 */
export interface OpenStatusResponse {
  openStatus: { state: "open" | "break" | "closed"; opensAt: string | null; closesAt: string | null } | null;
}
