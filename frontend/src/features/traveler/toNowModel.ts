import type { NearbyInfo, RealtimeArea } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";

/** "지금 가도 괜찮을까요?" 구역이 그리는 값 (없는 값은 null > 카드 숨김) */
export interface NowModel {
  isSampleData: boolean;
  areaName: string | null;
  distanceMeters: number | null;
  crowd: { level: string; message: string | null; measuredTime: string | null } | null;
  forecasts: Array<{ time: string; level: string }>;
  weather: {
    temperature: string;
    message: string | null;
    sunsetTime: string | null;
    measuredTime: string | null;
  } | null;
  air: { grade: string; pm25: string | null; measuredTime: string | null } | null;
  eventCount: number;
  firstEventName: string | null;
}

/** 원문 시각 > "HH:mm" ("2026-12-11 20:00", ISO, "202612112000") */
export function toClockTime(sourceTime: string | null | undefined): string | null {
  if (!sourceTime) return null;
  const matched = sourceTime.match(/\d{2}:\d{2}/) ?? sourceTime.match(/^\d{8}(\d{2})(\d{2})/);
  if (!matched) return null;
  return matched.length === 3 ? `${matched[1]}:${matched[2]}` : matched[0];
}

/** 실시간 조회 > (조회 불가일 때만) 분석 때 붙인 값. 보여 줄 것이 없으면 null */
export function toNowModel(
  cityNow: CityNow | null,
  realtime: RealtimeArea | null,
  nearbyInfo: NearbyInfo | null,
): NowModel | null {
  const isLive = cityNow?.status === "ok";
  // 서울 밖·측정값 없음(notFound)은 예시 값으로 채우지 않음
  const fallback = !isLive && cityNow?.status !== "notFound" ? realtime : null;
  const events = (isLive ? cityNow.events : null) ?? [];
  const eventNames = events.length > 0 ? events.map((event) => event.name) : (nearbyInfo?.events ?? []).map((event) => event.title);
  const crowdLevel = isLive ? cityNow.crowd?.level : fallback?.congestionLevel;
  const temperature = isLive ? cityNow.weather?.temperature : fallback?.temperatureCelsius?.toFixed(1);
  const isSampleData = fallback?.dataSource === "DEMO";
  const fallbackTime = isSampleData ? null : toClockTime(fallback?.measuredAt);

  const model: NowModel = {
    isSampleData,
    areaName: (isLive ? cityNow.areaName : fallback?.areaName) ?? null,
    distanceMeters: (isLive ? cityNow.distanceMeters : fallback?.distanceMeters) ?? null,
    crowd: crowdLevel
      ? {
          level: crowdLevel,
          message: (isLive ? cityNow.crowd?.message : isSampleData ? null : fallback?.congestionMessage) ?? null,
          measuredTime: isLive ? toClockTime(cityNow.crowd?.measuredAt) : fallbackTime,
        }
      : null,
    forecasts: isLive
      ? (cityNow.crowd?.forecasts ?? [])
      : (fallback?.forecasts ?? []).map((forecast) => ({ time: forecast.time, level: forecast.congestionLevel })),
    weather: temperature
      ? {
          temperature,
          message: (isLive ? cityNow.weather?.precipitationMessage : fallback?.precipitationMessage) ?? null,
          sunsetTime: isLive ? toClockTime(cityNow.weather?.sunset) : null,
          measuredTime: isLive ? toClockTime(cityNow.weather?.observedAt) : fallbackTime,
        }
      : null,
    air:
      isLive && cityNow.air?.grade
        ? { grade: cityNow.air.grade, pm25: cityNow.air.pm25, measuredTime: toClockTime(cityNow.air.measuredAt) }
        : null,
    eventCount: eventNames.length,
    firstEventName: eventNames[0] ?? null,
  };
  return model.crowd || model.weather || model.air || model.eventCount > 0 ? model : null;
}
