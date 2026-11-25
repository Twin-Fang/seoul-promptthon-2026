import type {
  RealtimeArea,
  RealtimeUnavailableReason,
} from "@/api/seoulitApiTypes";
import { formatDistance, formatSeoulClockTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { LevelBars } from "@/design/components/LevelBars";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import {
  MAXIMUM_CONGESTION_BAR_LEVEL,
  toCongestionBadgeTone,
  toCongestionBarLevel,
} from "./congestionLevels";

interface RealtimeStatusProps {
  realtime: RealtimeArea | null;
  unavailableReason: RealtimeUnavailableReason | null;
  messages: TravelerMessages;
}

/** 실시간 칸: 지금 혼잡·기온, 시간대별 예측 막대, 예시 값이면 배지, 없으면 이유 한 줄 */
export function RealtimeStatus({
  realtime,
  unavailableReason,
  messages,
}: RealtimeStatusProps) {
  if (realtime === null) {
    return (
      <p className="text-sm text-text-muted">
        <span className="font-semibold">{messages.noLiveDataTitle}</span>
        {unavailableReason !== null &&
          ` · ${messages.realtimeUnavailableReasonText[unavailableReason] ?? unavailableReason}`}
      </p>
    );
  }

  const toCongestionText = (congestionLevel: string) =>
    messages.congestionLevelText[congestionLevel] ?? congestionLevel;

  return (
    <div className="perforation-top flex flex-col gap-3 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label-caps">
          {messages.realtimeNowLabel}
        </span>
        {realtime.congestionLevel !== null && (
          <Badge tone={toCongestionBadgeTone(realtime.congestionLevel)}>
            {toCongestionText(realtime.congestionLevel)}
          </Badge>
        )}
        {realtime.temperatureCelsius !== null && (
          <span className="font-mono text-sm font-semibold text-text tabular-nums">
            {realtime.temperatureCelsius.toFixed(1)}°C
          </span>
        )}
        {/* 예시 값은 측정 시각을 적지 않음 (측정값처럼 읽히지 않게) */}
        {realtime.measuredAt !== null && realtime.dataSource !== "DEMO" && (
          <span className="text-xs text-text-muted">
            {messages.formatMeasuredAt(
              formatSeoulClockTime(realtime.measuredAt),
            )}
          </span>
        )}
        {realtime.dataSource === "DEMO" && (
          <Badge tone="outline">{messages.sampleDataBadge}</Badge>
        )}
      </div>

      {realtime.forecasts.length > 0 && (
        <div>
          <p className="label-caps mb-2">
            {messages.forecastLabel}
          </p>
          <LevelBars
            chartLabel={messages.forecastLabel}
            maximumLevel={MAXIMUM_CONGESTION_BAR_LEVEL}
            items={realtime.forecasts.map((forecast) => ({
              itemKey: forecast.time,
              tickLabel: formatSeoulClockTime(forecast.time).slice(0, 2),
              level: toCongestionBarLevel(forecast.congestionLevel),
              description: `${formatSeoulClockTime(forecast.time)} ${toCongestionText(forecast.congestionLevel)}`,
            }))}
          />
        </div>
      )}

      {/* 예시 값의 안내 문장은 배지로 대신함 */}
      {realtime.congestionMessage && realtime.dataSource !== "DEMO" && (
        <p className="text-xs text-text-muted">{realtime.congestionMessage}</p>
      )}
      {realtime.precipitationMessage && (
        <p className="text-xs text-text-muted">
          {realtime.precipitationMessage}
        </p>
      )}
      <p className="text-xs text-text-muted">
        {(realtime.dataSource === "DEMO"
          ? messages.formatNearestSampleArea
          : messages.formatNearArea)(
          realtime.areaName,
          formatDistance(realtime.distanceMeters),
        )}
      </p>
    </div>
  );
}
