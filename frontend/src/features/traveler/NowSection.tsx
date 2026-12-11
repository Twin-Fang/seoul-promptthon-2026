import { formatDistance } from "@/core/seoulitFormatters";
import { ExampleTag } from "@/design/components/ExampleTag";
import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CongestionForecastBars } from "./CongestionForecastBars";
import { toCongestionTextClassName } from "./congestionLevels";
import { toResultAnchorId } from "./resultSectionIds";
import type { FilledNowModel, NowExampleKey } from "./withNowExamples";

interface NowCardProps {
  iconName: IconName;
  label: string;
  // 큰 값과 의미색
  valueText: string;
  valueClassName?: string;
  description: string | null | undefined | false;
  sourceText: string | null;
  // 예시 값 칸이면 표시 문구
  exampleLabel?: string | null;
}

function NowCard({ iconName, label, valueText, valueClassName = "text-text", description, sourceText, exampleLabel }: NowCardProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-field bg-surface-muted p-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text">
          <Icon name={iconName} className="size-4 text-tag-teal" />
          {label}
        </p>
        {exampleLabel && <ExampleTag label={exampleLabel} />}
      </div>
      <p className={joinClassNames("mt-2 text-title font-bold break-keep tabular-nums", valueClassName)}>
        {valueText}
      </p>
      {description && <p className="text-base font-medium break-words text-text">{description}</p>}
      {sourceText && <p className="mt-auto text-sm text-text-muted">{sourceText}</p>}
    </div>
  );
}

/** "지금 가도 괜찮을까요?": 혼잡도, 날씨, 대기질, 주변 행사 카드 + 시간대별 혼잡 막대 (빈 칸은 예시 값과 표시) */
export function NowSection({ model, messages }: { model: FilledNowModel; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  // 서울시 안내 문장은 한국어 원문이라 한국어 화면에서만 표시
  const toSourceSentence = (sentence: string | null) => (messages.uiLanguage === "ko" ? sentence : null);
  const toExampleLabel = (key: NowExampleKey) => (model.exampleKeys.has(key) ? resultMessages.exampleLabel : null);
  const toSourceText = (measuredTime: string | null, key: NowExampleKey) =>
    model.exampleKeys.has(key)
      ? null
      : model.isSampleData
      ? messages.sampleDataBadge
      : [resultMessages.realtimeCheckTitle, measuredTime && messages.formatMeasuredAt(measuredTime)]
          .filter(Boolean)
          .join(", ");
  const areaText =
    model.areaName !== null &&
    model.distanceMeters !== null &&
    (model.isSampleData ? messages.formatNearestSampleArea : messages.formatNearArea)(
      model.areaName,
      formatDistance(model.distanceMeters),
    );

  return (
    <section id={toResultAnchorId("now")} className="flex scroll-mt-32 animate-rise flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-feature font-bold tracking-tight break-keep text-text">
          {resultMessages.nowTitle}
        </h2>
        {model.isSampleData && <ExampleTag label={messages.sampleDataBadge} />}
      </div>
      <div className="grid items-stretch gap-3 lg:grid-cols-2">
        <div className="grid gap-3 sm:grid-cols-2">
          {model.crowd && (
            <NowCard
              iconName="people"
              label={resultMessages.congestionLabel}
              valueText={messages.congestionLevelText[model.crowd.level] ?? model.crowd.level}
              valueClassName={toCongestionTextClassName(model.crowd.level)}
              description={areaText || toSourceSentence(model.crowd.message)}
              sourceText={toSourceText(model.crowd.measuredTime, "crowd")}
              exampleLabel={toExampleLabel("crowd")}
            />
          )}
          {model.weather && (
            <NowCard
              iconName="sun"
              label={resultMessages.weatherLabel}
              valueText={`${model.weather.temperature}°C`}
              valueClassName="text-weather"
              description={[
                toSourceSentence(model.weather.message),
                model.weather.sunsetTime && resultMessages.formatSunset(model.weather.sunsetTime),
              ]
                .filter(Boolean)
                .join(" · ")}
              sourceText={toSourceText(model.weather.measuredTime, "weather")}
              exampleLabel={toExampleLabel("weather")}
            />
          )}
          {model.air && (
            <NowCard
              iconName="wind"
              label={resultMessages.airLabel}
              valueText={resultMessages.airGradeText[model.air.grade] ?? model.air.grade}
              description={model.air.pm25 && resultMessages.formatFineDust(model.air.pm25)}
              sourceText={toSourceText(model.air.measuredTime, "air")}
              exampleLabel={toExampleLabel("air")}
            />
          )}
          {model.eventCount > 0 && (
            <NowCard
              iconName="sparkles"
              label={messages.nearbyEventsTitle}
              valueText={resultMessages.formatEventCount(model.eventCount)}
              description={model.firstEventName}
              sourceText={null}
              exampleLabel={toExampleLabel("events")}
            />
          )}
        </div>
        {model.forecasts.length > 0 && (
          <div className="flex min-w-0 flex-col items-end gap-2 *:w-full">
            <CongestionForecastBars forecasts={model.forecasts} messages={messages} />
            {model.exampleKeys.has("forecasts") && (
              <span className="!w-auto">
                <ExampleTag label={resultMessages.exampleLabel} />
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
