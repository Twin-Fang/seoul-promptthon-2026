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
    forecasts: Array<{ time: string; level: string; populationMinimum?: string | null; populationMaximum?: string | null }>;
    populationMinimum?: string | null;
    populationMaximum?: string | null;
  } | null;
  weather?: {
    observedAt: string | null;
    temperature: string | null;
    precipitationMessage: string | null;
    sunset?: string | null;
    sunrise?: string | null;
    minimumTemperature?: string | null;
    maximumTemperature?: string | null;
  } | null;
  air?: {
    grade: string | null;
    pm25: string | null;
    measuredAt: string | null;
    station: string | null;
    message?: string | null;
    pm10?: string | null;
  } | null;
  events?: Array<{ name: string; period: string | null; place: string | null; url: string | null; isPaid?: string | null; thumbnailUrl?: string | null }>;
}

/** 지금 상황 카드별 AI 안내 (GET /api/places/city-now-guide): 없는 카드는 null */
export interface NowGuide {
  crowd: string | null;
  weather: string | null;
  air: string | null;
}

export interface Transit {
  status: LiveStatus;
  subwayArrivals?: Array<{
    station: string;
    // 화면 언어로 번역한 역 이름 (없으면 station)
    displayStation?: string;
    line: string | null;
    direction: string | null;
    message: string | null;
  }>;
  busStops?: Array<{
    name: string;
    // 화면 언어로 번역한 이름 "번역 (한국어 이름)" (없으면 name)
    displayName?: string;
    distanceMeters: number;
    stopNumber?: string | null;
    arrivals: Array<{
      route: string;
      firstArrival: string | null;
      secondArrival?: string | null;
      direction?: string | null;
      routeType?: string | null;
    }>;
  }>;
  parkingLots?: Array<{
    name: string;
    displayName?: string;
    capacity: number | null;
    parkedCount: number | null;
    distanceMeters?: number | null;
    walkMinutes?: number | null;
    feeText?: string | null;
    address?: string | null;
  }>;
  bikeStations?: Array<{ name: string; displayName?: string; distanceMeters: number; availableBikes: number | null; totalRacks?: number | null }>;
}

/** 영업 상태 (GET /api/places/open-status): openStatus 가 null 이면 모름 */
export interface OpenStatusResponse {
  openStatus: { state: "open" | "break" | "closed"; opensAt: string | null; closesAt: string | null } | null;
}
