import type { NearbyInfo, RealtimeArea } from "@/api/seoulitApiTypes";
import type { CityNow, NowGuide } from "@/api/seoulitLiveInfoApiTypes";
import { toNowEvents, type NowEvent } from "./toNowEvents.ts";

/** "지금 가도 괜찮을까요?" 구역이 그리는 값 (없는 값은 null > 카드 숨김) */
export interface NowModel {
  areaName: string | null;
  distanceMeters: number | null;
  crowd: {
    level: string;
    message: string | null;
    measuredTime: string | null;
    populationRange: [string, string] | null;
    // AI가 정리한 안내 문장 (없으면 null > 서울시 원문 유지)
    guide: string | null;
  } | null;
  forecasts: Array<{ time: string; level: string }>;
  weather: {
    temperature: string;
    message: string | null;
    sunsetTime: string | null;
    sunriseTime: string | null;
    temperatureRange: [string, string] | null;
    measuredTime: string | null;
    guide: string | null;
  } | null;
  air: {
    grade: string;
    pm25: string | null;
    pm10: string | null;
    message: string | null;
    station: string | null;
    measuredTime: string | null;
    guide: string | null;
  } | null;
  eventCount: number;
  // 대표 행사 (제목은 기관 접두어 제거)
  events: NowEvent[];
}

/** 원문 시각 > "HH:mm" ("2026-12-11 20:00", ISO, "202612112000") */
export function toClockTime(sourceTime: string | null | undefined): string | null {
  if (!sourceTime) return null;
  const matched = sourceTime.match(/\d{2}:\d{2}/) ?? sourceTime.match(/^\d{8}(\d{2})(\d{2})/);
  if (!matched) return null;
  return matched.length === 3 ? `${matched[1]}:${matched[2]}` : matched[0];
}

// 두 값이 모두 있을 때만
const toRange = (minimum?: string | null, maximum?: string | null): [string, string] | null =>
  minimum && maximum ? [minimum, maximum] : null;

/** 실시간 조회 > (조회 불가일 때만) 분석 때 붙인 값. 보여 줄 것이 없으면 null */
export function toNowModel(
  cityNow: CityNow | null,
  realtime: RealtimeArea | null,
  nearbyInfo: NearbyInfo | null,
  options: { nowGuide?: NowGuide | null; todayText?: string } = {},
): NowModel | null {
  const isLive = cityNow?.status === "ok";
  // notFound(서울 밖·측정값 없음)는 비움, DEMO(예전 저장 결과)는 실측이 아니라 제외
  const fallback = !isLive && cityNow?.status !== "notFound" && realtime?.dataSource !== "DEMO" ? realtime : null;
  const nowEvents = toNowEvents(isLive ? cityNow.events : null, nearbyInfo?.events, options.todayText ?? "오늘");
  // 안내는 실시간 측정값으로 만든 것이라 실시간일 때만 붙임
  const guide = isLive ? options.nowGuide : null;
  const crowdLevel = isLive ? cityNow.crowd?.level : fallback?.congestionLevel;
  const temperature = isLive ? cityNow.weather?.temperature : fallback?.temperatureCelsius?.toFixed(1);
  const fallbackTime = toClockTime(fallback?.measuredAt);

  const model: NowModel = {
    areaName: (isLive ? cityNow.areaName : fallback?.areaName) ?? null,
    distanceMeters: (isLive ? cityNow.distanceMeters : fallback?.distanceMeters) ?? null,
    crowd: crowdLevel
      ? {
          level: crowdLevel,
          message: (isLive ? cityNow.crowd?.message : fallback?.congestionMessage) ?? null,
          measuredTime: isLive ? toClockTime(cityNow.crowd?.measuredAt) : fallbackTime,
          populationRange: isLive ? toRange(cityNow.crowd?.populationMinimum, cityNow.crowd?.populationMaximum) : null,
          guide: guide?.crowd ?? null,
        }
      : null,
    forecasts: isLive
      ? (cityNow.crowd?.forecasts ?? [])
      : (fallback?.forecasts ?? []).map((forecast) => ({ time: forecast.time, level: forecast.congestionLevel })),
    weather: temperature
      ? {
          temperature,
          sunriseTime: isLive ? toClockTime(cityNow.weather?.sunrise) : null,
          temperatureRange: isLive ? toRange(cityNow.weather?.minimumTemperature, cityNow.weather?.maximumTemperature) : null,
          message: (isLive ? cityNow.weather?.precipitationMessage : fallback?.precipitationMessage) ?? null,
          sunsetTime: isLive ? toClockTime(cityNow.weather?.sunset) : null,
          measuredTime: isLive ? toClockTime(cityNow.weather?.observedAt) : fallbackTime,
          guide: guide?.weather ?? null,
        }
      : null,
    air:
      isLive && cityNow.air?.grade
        ? {
            grade: cityNow.air.grade,
            pm25: cityNow.air.pm25,
            pm10: cityNow.air.pm10 ?? null,
            message: cityNow.air.message ?? null,
            station: cityNow.air.station,
            measuredTime: toClockTime(cityNow.air.measuredAt),
            guide: guide?.air ?? null,
          }
        : null,
    eventCount: nowEvents.count,
    events: nowEvents.events,
  };
  return model.crowd || model.weather || model.air || model.eventCount > 0 ? model : null;
}
