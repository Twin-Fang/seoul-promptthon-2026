import { toIntlLocale } from "@/core/uiLanguages";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { MAXIMUM_CONGESTION_BAR_LEVEL, toCongestionBarLevel } from "./congestionLevels";
import { toClockTime } from "./toNowModel";

// 시안의 막대 3단계 (한산 청록, 보통 주황, 붐빔 분홍): 상한 = 12시간 최대 인구 대비 비율
const CROWD_TIERS = [
  { upperRatio: 0.5, heightPercent: 38, colorClassName: "bg-tag-teal" },
  { upperRatio: 0.8, heightPercent: 68, colorClassName: "bg-tag-orange" },
  { upperRatio: 1, heightPercent: 100, colorClassName: "bg-tag-pink" },
];
// 서울시 혼잡 단계(1 여유, 2 보통, 3 약간 붐빔, 4 붐빔) > 막대 단계
const CROWD_TIER_INDEX_BY_LEVEL = [0, 0, 1, 2];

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

/** 최대 대비 인구 비율 > 상한을 넘지 않는 첫 단계 */
function toCrowdTierIndex(populationRatio: number): number {
  return CROWD_TIERS.findIndex((tier) => populationRatio <= tier.upperRatio);
}

/** 시간대별 혼잡 막대: 인구·혼잡 단계 > 3단계 색과 높이, 가장 한산한 시간 강조 */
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
  // 서울시 단계가 더 높으면 그쪽을 따름 (실제 "붐빔"이 청록으로 보이지 않게)
  const barTiers = forecasts.map((_, forecastIndex) => {
    const officialTierIndex = CROWD_TIER_INDEX_BY_LEVEL[levels[forecastIndex] - 1];
    const populationTierIndex = hasAllPopulations
      ? toCrowdTierIndex(crowdValues[forecastIndex] / busiestValue)
      : 0;
    return CROWD_TIERS[Math.max(officialTierIndex, populationTierIndex)];
  });
  const toHourText = (isoDateTime: string) => toClockTime(isoDateTime)?.slice(0, 2) ?? "";

  const resultMessages = getResultMessages(messages.uiLanguage);
  const populationFormatter = new Intl.NumberFormat(toIntlLocale(messages.uiLanguage));

  return (
    // 판 높이는 내용 기준 시안 426 (왼쪽 카드에 맞춰 늘리지 않음)
    <div className="flex min-h-106.5 flex-col rounded-field bg-surface-muted px-6 pt-8 pb-8 sm:px-10 sm:pt-10 sm:pb-13">
      <div>
        <p className="font-display text-feature leading-8 font-bold tracking-heading break-keep text-text">
          {resultMessages.formatCalmestTime(toHourText(forecasts[calmestIndex].time))}
        </p>
        <p className="mt-3 text-lg leading-none font-medium tracking-compact text-text">{resultMessages.forecastHint}</p>
      </div>
      {/* 막대 폭 최대 60, 간격 12: 13개면 924 로 가운데 정렬 (시안 137:6767) */}
      <ol aria-label={messages.forecastLabel} className="mt-auto flex items-end justify-center gap-1 sm:gap-3">
        {forecasts.map((forecast, forecastIndex) => {
          const levelText =
            messages.congestionLevelText[forecast.level] ?? forecast.level;
          // 마우스를 올리면 단계와 예상 인구 범위
          const barTitle = hasAllPopulations
            ? `${levelText} · ${populationFormatter.format(Number(forecast.populationMinimum))}~${populationFormatter.format(Number(forecast.populationMaximum))}`
            : levelText;
          const isCalmest = forecastIndex === calmestIndex;
          // 좁은 화면: 시각이 서로 붙으므로 한산한 시각을 기준으로 한 칸씩 건너 표시
          const isHiddenOnNarrowScreen = Math.abs(forecastIndex - calmestIndex) % 2 === 1;
          return (
            <li key={forecast.time} title={barTitle} className="flex min-w-0 max-w-15 flex-1 flex-col items-center">
              <span className="relative h-43.75 w-full">
                <span
                  className={joinClassNames(
                    "absolute inset-x-0 bottom-0 origin-bottom animate-grow-y rounded-notice",
                    barTiers[forecastIndex].colorClassName,
                  )}
                  style={{ height: `${barTiers[forecastIndex].heightPercent}%` }}
                />
              </span>
              {/* 시각 줄 높이 28: 한산한 시각은 청록 알약 (시안 137:6798) */}
              <span
                className={joinClassNames(
                  "mt-1.5 flex h-7 items-center justify-center rounded-full text-xs leading-none whitespace-nowrap tabular-nums sm:text-sm xl:text-base",
                  isHiddenOnNarrowScreen && "max-sm:invisible",
                  isCalmest ? "bg-tag-teal px-3 font-medium text-on-photo" : "tracking-compact text-text-subtitle",
                )}
              >
                {resultMessages.formatHourTick(toHourText(forecast.time))}
              </span>
              <span className="sr-only">{levelText}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
