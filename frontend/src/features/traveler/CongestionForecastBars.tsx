import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { MAXIMUM_CONGESTION_BAR_LEVEL, toCongestionBarLevel } from "./congestionLevels";
import { toClockTime } from "./toNowModel";

// 혼잡 단계(1~4)별 막대 색 (여유·보통 청록, 약간 붐빔 주황, 붐빔 분홍)
const BAR_COLOR_CLASS_NAME_BY_LEVEL = ["bg-verified", "bg-verified", "bg-tag-orange", "bg-brand"];
// 인구 예보가 없을 때의 단계별 높이(%)
const BAR_HEIGHT_PERCENT_BY_LEVEL = [40, 40, 70, 100];
// 가장 적은 시간도 막대가 보이는 최소 높이(%)
const MINIMUM_BAR_HEIGHT_PERCENT = 12;

interface HourlyForecast {
  time: string;
  level: string;
  populationMinimum?: string | null;
  populationMaximum?: string | null;
}

/** 예상 인구 범위 > 가운데 값 (값이 없으면 null) */
function toExpectedPopulation(forecast: HourlyForecast): number | null {
  const middle = (Number(forecast.populationMinimum) + Number(forecast.populationMaximum)) / 2;
  return Number.isFinite(middle) && middle > 0 ? middle : null;
}

/** 시간대별 혼잡 막대: 높이는 예상 인구, 색은 혼잡 단계, 가장 한산한 시간 강조 */
export function CongestionForecastBars({
  forecasts,
  messages,
}: {
  forecasts: HourlyForecast[];
  messages: TravelerMessages;
}) {
  const levels = forecasts.map((forecast) =>
    Math.min(MAXIMUM_CONGESTION_BAR_LEVEL, toCongestionBarLevel(forecast.level)),
  );
  // 밤에는 전부 같은 단계라, 인구 값이 모두 있으면 인구로 비교
  const populations = forecasts.map(toExpectedPopulation);
  const hasAllPopulations = populations.every((population) => population !== null);
  const crowdValues = hasAllPopulations ? (populations as number[]) : levels;
  const calmestIndex = crowdValues.indexOf(Math.min(...crowdValues));
  const busiestValue = Math.max(...crowdValues);
  const barHeightPercents = forecasts.map((_, forecastIndex) =>
    hasAllPopulations
      ? Math.max(MINIMUM_BAR_HEIGHT_PERCENT, Math.round((crowdValues[forecastIndex] / busiestValue) * 100))
      : BAR_HEIGHT_PERCENT_BY_LEVEL[levels[forecastIndex] - 1],
  );
  const toHourText = (isoDateTime: string) => toClockTime(isoDateTime)?.slice(0, 2) ?? "";

  return (
    <div className="flex flex-col gap-4 rounded-field bg-surface-muted p-5">
      <div>
        <p className="font-display text-title font-bold break-keep text-text">
          {getResultMessages(messages.uiLanguage).formatCalmestTime(toHourText(forecasts[calmestIndex].time))}
        </p>
        <p className="text-sm text-text-muted">{getResultMessages(messages.uiLanguage).forecastHint}</p>
      </div>
      <ol aria-label={messages.forecastLabel} className="flex flex-1 items-stretch gap-1.5">
        {forecasts.map((forecast, forecastIndex) => {
          const levelText =
            messages.congestionLevelText[forecast.level] ?? forecast.level;
          // 마우스를 올리면 단계와 예상 인구 범위
          const barTitle = hasAllPopulations
            ? `${levelText} · ${Number(forecast.populationMinimum).toLocaleString()}~${Number(forecast.populationMaximum).toLocaleString()}`
            : levelText;
          const isCalmest = forecastIndex === calmestIndex;
          return (
            <li key={forecast.time} title={barTitle} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
              {/* 부모 높이가 min-height 뿐이어도 % 높이가 먹도록 막대는 absolute */}
              <span className="relative min-h-32 w-full flex-1">
                <span
                  className={joinClassNames(
                    "absolute inset-x-0 bottom-0 origin-bottom animate-grow-y rounded-notice",
                    BAR_COLOR_CLASS_NAME_BY_LEVEL[levels[forecastIndex] - 1],
                  )}
                  style={{ height: `${barHeightPercents[forecastIndex]}%` }}
                />
              </span>
              <span
                className={joinClassNames(
                  "rounded-full px-1.5 py-0.5 font-mono text-xs tabular-nums",
                  isCalmest ? "bg-verified font-bold text-on-photo" : "text-text-muted",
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
