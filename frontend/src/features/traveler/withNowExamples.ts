import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import type { NowModel } from "./toNowModel";

export type NowExampleKey = "crowd" | "weather" | "air" | "events" | "forecasts";

export type FilledNowModel = NowModel & { exampleKeys: ReadonlySet<NowExampleKey> };

/** "지금 가도 괜찮을까요?" 의 빈 칸만 예시로 채우고, 채운 칸을 기록 (예시 표시용) */
export function withNowExamples(model: NowModel | null, example: CityNow): FilledNowModel {
  const exampleKeys = new Set<NowExampleKey>();
  const pickOrExample = <Value>(key: NowExampleKey, value: Value | null, exampleValue: Value): Value => {
    if (value !== null) return value;
    exampleKeys.add(key);
    return exampleValue;
  };
  const events = example.events ?? [];
  const hasEvents = (model?.eventCount ?? 0) > 0;
  if (!hasEvents) exampleKeys.add("events");

  return {
    isSampleData: model?.isSampleData ?? false,
    areaName: model?.areaName ?? null,
    distanceMeters: model?.distanceMeters ?? null,
    crowd: pickOrExample("crowd", model?.crowd ?? null, {
      level: example.crowd?.level ?? "",
      message: null,
      measuredTime: null,
    }),
    weather: pickOrExample("weather", model?.weather ?? null, {
      temperature: example.weather?.temperature ?? "",
      message: example.weather?.precipitationMessage ?? null,
      sunsetTime: null,
      measuredTime: null,
    }),
    air: pickOrExample("air", model?.air ?? null, {
      grade: example.air?.grade ?? "",
      pm25: example.air?.pm25 ?? null,
      measuredTime: null,
    }),
    forecasts: pickOrExample("forecasts", model?.forecasts.length ? model.forecasts : null, example.crowd?.forecasts ?? []),
    eventCount: model && hasEvents ? model.eventCount : events.length,
    firstEventName: model && hasEvents ? model.firstEventName : (events[0]?.name ?? null),
    exampleKeys,
  };
}
