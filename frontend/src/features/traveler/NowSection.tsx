import { formatDistance } from "@/core/seoulitFormatters";
import { joinClassNames } from "@/design/joinClassNames";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CongestionForecastBars } from "./CongestionForecastBars";
import { toCongestionTextClassName } from "./congestionLevels";
import { NowCard } from "./NowCard";
import { NowEventCard } from "./NowEventCard";
import { ResultCardSection } from "./ResultCardSection";
import type { NowModel } from "./toNowModel";
import type { SeoulitDataToolName } from "@/i18n/mcpMessages";

/** "지금 가도 괜찮을까요?": 혼잡도, 날씨, 대기질, 주변 행사 카드 + 시간대별 혼잡 막대 (값이 있는 칸만) */
export function NowSection({
  model,
  mcpTools,
  messages,
}: {
  model: NowModel;
  // 제목 아래 작은 출처 표시 (없으면 생략)
  mcpTools?: { toolNames: SeoulitDataToolName[]; label: string };
  messages: TravelerMessages;
}) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const factMessages = getPlaceFactMessages(messages.uiLanguage);
  // 값이 있는 줄만
  const toLines = (...lines: Array<string | false | null | undefined>) => lines.filter(Boolean).join("\n");
  // 서울시 안내 문장은 한국어 원문이라 한국어 화면에서만 표시
  const toSourceSentence = (sentence: string | null) => (messages.uiLanguage === "ko" ? sentence : null);
  const toSourceText = (measuredTime: string | null) =>
    [resultMessages.realtimeCheckTitle, measuredTime]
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
    <ResultCardSection
      sectionId="now"
      title={resultMessages.nowTitle}
      mcpTools={mcpTools}
      asideText={asOfTime ? resultMessages.formatAsOf(asOfTime) : undefined}
    >
      <div className={joinClassNames("grid items-start gap-4", isSplit && "lg:grid-cols-[698fr_1046fr]")}>
        {hasCards && (
          <div className={joinClassNames("grid gap-x-4.5 gap-y-4 sm:grid-cols-2", !isSplit && "lg:grid-cols-4")}>
            {model.crowd && (
              <NowCard
                iconName="people"
                iconSizeClassName="h-4.75 w-6.25"
                label={resultMessages.congestionLabel}
                valueText={messages.congestionLevelText[model.crowd.level] ?? model.crowd.level}
                valueClassName={toCongestionTextClassName(model.crowd.level)}
                guideText={model.crowd.guide}
                trailingText={resultMessages.aiGuideLabel}
                description={toLines(
                  areaText,
                  toSourceSentence(model.crowd.message),
                  model.crowd.populationRange && factMessages.formatPopulation(...model.crowd.populationRange),
                )}
                sourceText={toSourceText(model.crowd.measuredTime)}
              />
            )}
            {model.weather && (
              <NowCard
                iconName="sun"
                iconSizeClassName="h-4.75 w-5.5"
                label={resultMessages.weatherLabel}
                valueText={`${Number(model.weather.temperature)}°C`}
                valueClassName="text-weather"
                guideText={model.weather.guide}
                trailingText={resultMessages.aiGuideLabel}
                description={toLines(
                  toSourceSentence(model.weather.message),
                  model.weather.temperatureRange && factMessages.formatTemperatureRange(...model.weather.temperatureRange),
                  model.weather.sunriseTime && factMessages.formatSunrise(model.weather.sunriseTime),
                  model.weather.sunsetTime && resultMessages.formatSunset(model.weather.sunsetTime),
                )}
                sourceText={toSourceText(model.weather.measuredTime)}
              />
            )}
            {model.air && (
              <NowCard
                iconName="wind"
                iconSizeClassName="h-4.75 w-5"
                label={resultMessages.airLabel}
                valueText={resultMessages.airGradeText[model.air.grade] ?? model.air.grade}
                guideText={model.air.guide}
                trailingText={resultMessages.aiGuideLabel}
                description={toLines(
                  model.air.pm25 && resultMessages.formatFineDust(model.air.pm25),
                  model.air.pm10 && factMessages.formatCoarseDust(model.air.pm10),
                  model.air.station && `${factMessages.stationLabel} ${model.air.station}`,
                  toSourceSentence(model.air.message),
                )}
                sourceText={toSourceText(model.air.measuredTime)}
              />
            )}
            {model.eventCount > 0 && <NowEventCard eventCount={model.eventCount} events={model.events} resultMessages={resultMessages} />}
          </div>
        )}
        {hasForecasts && (
          <div className="min-w-0">
            <CongestionForecastBars forecasts={model.forecasts} messages={messages} />
          </div>
        )}
      </div>
    </ResultCardSection>
  );
}
