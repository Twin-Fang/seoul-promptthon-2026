import type {
  RealtimeArea,
  RealtimeUnavailableReason,
} from "@/api/seoulitApiTypes";
import { formatDistance, formatSeoulClockTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toCongestionBadgeTone } from "./toCongestionBadgeTone";

interface RealtimeStatusProps {
  realtime: RealtimeArea | null;
  unavailableReason: RealtimeUnavailableReason | null;
  messages: TravelerMessages;
}

/** 실시간 칸: 지금 혼잡·예측·기온, 없으면 이유 한 줄 */
export function RealtimeStatus({
  realtime,
  unavailableReason,
  messages,
}: RealtimeStatusProps) {
  if (realtime === null) {
    return (
      <p className="text-xs text-text-subtle">
        <span className="font-semibold">{messages.noLiveDataTitle}</span>
        {unavailableReason !== null &&
          ` · ${messages.realtimeUnavailableReasonText[unavailableReason] ?? unavailableReason}`}
      </p>
    );
  }

  const toCongestionText = (congestionLevel: string) =>
    messages.congestionLevelText[congestionLevel] ?? congestionLevel;

  return (
    <div className="rounded-md bg-surface-muted p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-text-muted">
          {messages.realtimeNowLabel}
        </span>
        {realtime.congestionLevel !== null && (
          <Badge tone={toCongestionBadgeTone(realtime.congestionLevel)}>
            {toCongestionText(realtime.congestionLevel)}
          </Badge>
        )}
        {realtime.temperatureCelsius !== null && (
          <span className="text-sm font-semibold text-text tabular-nums">
            {realtime.temperatureCelsius.toFixed(1)}°C
          </span>
        )}
        {realtime.measuredAt !== null && (
          <span className="text-xs text-text-subtle">
            {messages.formatMeasuredAt(
              formatSeoulClockTime(realtime.measuredAt),
            )}
          </span>
        )}
      </div>

      {realtime.forecasts.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-text-muted">
            {messages.forecastLabel}
          </span>
          {realtime.forecasts.map((forecast) => (
            <Badge
              key={forecast.time}
              tone={toCongestionBadgeTone(forecast.congestionLevel)}
            >
              {formatSeoulClockTime(forecast.time)}{" "}
              {toCongestionText(forecast.congestionLevel)}
            </Badge>
          ))}
        </div>
      )}

      {realtime.congestionMessage && (
        <p className="mt-3 text-xs text-text-muted">
          {realtime.congestionMessage}
        </p>
      )}
      {realtime.precipitationMessage && (
        <p className="mt-1 text-xs text-text-muted">
          {realtime.precipitationMessage}
        </p>
      )}
      <p className="mt-2 text-xs text-text-subtle">
        {messages.formatNearArea(
          realtime.areaName,
          formatDistance(realtime.distanceMeters),
        )}
      </p>
    </div>
  );
}
