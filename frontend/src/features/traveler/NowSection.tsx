import { formatDistance } from "@/core/seoulitFormatters";
import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CongestionForecastBars } from "./CongestionForecastBars";
import { toCongestionTextClassName } from "./congestionLevels";
import { toResultAnchorId } from "./resultSectionIds";
import type { NowModel } from "./toNowModel";

interface NowCardProps {
  iconName: IconName;
  label: string;
  // 큰 값과 의미색
  valueText: string;
  valueClassName?: string;
  description: string | null | undefined | false;
  sourceText: string | null;
}

function NowCard({ iconName, label, valueText, valueClassName = "text-text", description, sourceText }: NowCardProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-field bg-surface-muted p-5">
      <p className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text">
        <Icon name={iconName} className="size-4 text-tag-teal" />
        {label}
      </p>
      <p className={joinClassNames("mt-2 text-title font-bold break-keep tabular-nums", valueClassName)}>
        {valueText}
      </p>
      {description && <p className="text-base font-medium break-words text-text">{description}</p>}
      {sourceText && <p className="mt-auto text-sm text-text-muted">{sourceText}</p>}
    </div>
  );
}

/** "지금 가도 괜찮을까요?": 혼잡도, 날씨, 대기질, 주변 행사 카드 + 시간대별 혼잡 막대 (값이 있는 칸만) */
export function NowSection({ model, messages }: { model: NowModel; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  // 서울시 안내 문장은 한국어 원문이라 한국어 화면에서만 표시
  const toSourceSentence = (sentence: string | null) => (messages.uiLanguage === "ko" ? sentence : null);
  const toSourceText = (measuredTime: string | null) =>
    [resultMessages.realtimeCheckTitle, measuredTime && messages.formatMeasuredAt(measuredTime)]
      .filter(Boolean)
      .join(", ");
  const areaText =
    model.areaName !== null &&
    model.distanceMeters !== null &&
    messages.formatNearArea(model.areaName, formatDistance(model.distanceMeters));
  const hasCards = Boolean(model.crowd || model.weather || model.air) || model.eventCount > 0;
  const hasForecasts = model.forecasts.length > 0;
  // 제목 줄 기준 시각: 혼잡 > 날씨 > 대기질 측정 시각
  const asOfTime = model.crowd?.measuredTime ?? model.weather?.measuredTime ?? model.air?.measuredTime;
  // 카드와 막대가 모두 있으면 좌우 2단, 한쪽만 있으면 전체 폭
  const isSplit = hasCards && hasForecasts;

  return (
    <section id={toResultAnchorId("now")} className="flex scroll-mt-32 animate-rise flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-feature font-bold tracking-tight break-keep text-text">
          {resultMessages.nowTitle}
        </h2>
        {asOfTime && <p className="text-base text-text-muted">{resultMessages.formatAsOf(asOfTime)}</p>}
      </div>
      <div className={joinClassNames("grid items-stretch gap-3", isSplit && "lg:grid-cols-[2fr_3fr]")}>
        {hasCards && (
          <div className={joinClassNames("grid gap-3 sm:grid-cols-2", !isSplit && "lg:grid-cols-4")}>
            {model.crowd && (
              <NowCard
                iconName="people"
                label={resultMessages.congestionLabel}
                valueText={messages.congestionLevelText[model.crowd.level] ?? model.crowd.level}
                valueClassName={toCongestionTextClassName(model.crowd.level)}
                description={areaText || toSourceSentence(model.crowd.message)}
                sourceText={toSourceText(model.crowd.measuredTime)}
              />
            )}
            {model.weather && (
              <NowCard
                iconName="sun"
                label={resultMessages.weatherLabel}
                valueText={`${Number(model.weather.temperature)}°C`}
                valueClassName="text-weather"
                description={[
                  toSourceSentence(model.weather.message),
                  model.weather.sunsetTime && resultMessages.formatSunset(model.weather.sunsetTime),
                ]
                  .filter(Boolean)
                  .join(" · ")}
                sourceText={toSourceText(model.weather.measuredTime)}
              />
            )}
            {model.air && (
              <NowCard
                iconName="wind"
                label={resultMessages.airLabel}
                valueText={resultMessages.airGradeText[model.air.grade] ?? model.air.grade}
                description={model.air.pm25 && resultMessages.formatFineDust(model.air.pm25)}
                sourceText={toSourceText(model.air.measuredTime)}
              />
            )}
            {model.eventCount > 0 && (
              <NowCard
                iconName="sparkles"
                label={resultMessages.nearbyEventLabel}
                valueText={resultMessages.formatEventCount(model.eventCount)}
                description={model.firstEventName}
                sourceText={null}
              />
            )}
          </div>
        )}
        {hasForecasts && (
          <div className="flex min-w-0 flex-col">
            <CongestionForecastBars forecasts={model.forecasts} messages={messages} />
          </div>
        )}
      </div>
    </section>
  );
}
