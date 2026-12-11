import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { MAXIMUM_CONGESTION_BAR_LEVEL, toCongestionBarLevel } from "./congestionLevels";
import { toClockTime } from "./toNowModel";

// 혼잡 단계(1~4)별 막대: 높이, 옅은 색
const BAR_CLASS_NAME_BY_LEVEL = [
  "h-1/4 bg-verified/35",
  "h-2/4 bg-tag-orange/35",
  "h-3/4 bg-brand/35",
  "h-full bg-brand/60",
];

/** 시간대별 혼잡 막대: 가장 덜 붐비는 첫 시간을 강조 */
export function CongestionForecastBars({
  forecasts,
  messages,
}: {
  forecasts: Array<{ time: string; level: string }>;
  messages: TravelerMessages;
}) {
  const levels = forecasts.map((forecast) =>
    Math.min(MAXIMUM_CONGESTION_BAR_LEVEL, toCongestionBarLevel(forecast.level)),
  );
  const calmestIndex = levels.indexOf(Math.min(...levels));
  const toHourText = (isoDateTime: string) => toClockTime(isoDateTime)?.slice(0, 2) ?? "";

  return (
    <div className="flex flex-col gap-4 rounded-field bg-surface-muted p-5">
      <div>
        <p className="text-lg font-bold text-selected-text">
          {getResultMessages(messages.uiLanguage).formatCalmestTime(toHourText(forecasts[calmestIndex].time))}
        </p>
        <p className="text-sm text-text-muted">{getResultMessages(messages.uiLanguage).forecastHint}</p>
      </div>
      <ol aria-label={messages.forecastLabel} className="flex flex-1 items-stretch gap-1.5">
        {forecasts.map((forecast, forecastIndex) => {
          const levelText =
            messages.congestionLevelText[forecast.level] ?? forecast.level;
          const isCalmest = forecastIndex === calmestIndex;
          return (
            <li key={forecast.time} title={levelText} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="flex min-h-32 w-full flex-1 items-end">
                <span
                  className={joinClassNames(
                    "w-full origin-bottom animate-grow-y rounded-notice",
                    BAR_CLASS_NAME_BY_LEVEL[levels[forecastIndex] - 1],
                    isCalmest && "border-2 border-brand bg-verified!",
                  )}
                />
              </span>
              <span
                className={joinClassNames(
                  "font-mono text-xs tabular-nums",
                  isCalmest ? "font-bold text-selected-text" : "text-text-muted",
                )}
              >
                {getResultMessages(messages.uiLanguage).formatHourTick(toHourText(forecast.time))}
              </span>
              <span className="sr-only">{levelText}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
