import { formatDistance } from "@/core/seoulitFormatters";
import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CongestionForecastBars } from "./CongestionForecastBars";
import { toCongestionTextClassName } from "./congestionLevels";
import { ResultCardSection } from "./ResultCardSection";
import type { NowModel } from "./toNowModel";

interface NowCardProps {
  iconName: IconName;
  // 머리 알약 아이콘 크기 (시안 SF Symbol 폭: 혼잡도 25, 날씨 22, 대기질 20, 행사 25 / 높이 19)
  iconSizeClassName: string;
  label: string;
  // 큰 값과 의미색
  valueText: string;
  valueClassName?: string;
  description: string | null | undefined | false;
  sourceText: string | null;
}

/** 작은 카드: 흰 알약 라벨 > 큰 값 > 설명 > 출처 (시안 340x205, 모서리 20, 여백 24) */
function NowCard({ iconName, iconSizeClassName, label, valueText, valueClassName = "text-text", description, sourceText }: NowCardProps) {
  return (
    <div className="flex min-h-51.25 flex-col items-start rounded-field bg-surface-muted p-6">
      <p className="flex items-center gap-2 rounded-full bg-surface px-5.75 py-3.5 text-base leading-none font-semibold tracking-compact text-text">
        <Icon name={iconName} className={`${iconSizeClassName} text-tag-teal`} />
        {label}
      </p>
      <p className={joinClassNames("mt-4 text-feature leading-8 font-bold tracking-heading break-keep tabular-nums", valueClassName)}>
        {valueText}
      </p>
      {/* 시안은 설명 한 줄: 첫 줄만 보이고 전체는 도움말과 전체 데이터에서 확인 */}
      {description && (
        <p title={description} className="mt-2.5 -mb-0.5 line-clamp-1 text-lg leading-5.5 font-medium tracking-compact break-all text-text">
          {description.split("\n")[0]}
        </p>
      )}
      {sourceText && <p className="mt-auto -mb-0.5 pt-3.5 text-base leading-5 tracking-compact text-text-subtitle">{sourceText}</p>}
    </div>
  );
}

/** "지금 가도 괜찮을까요?": 혼잡도, 날씨, 대기질, 주변 행사 카드 + 시간대별 혼잡 막대 (값이 있는 칸만) */
export function NowSection({ model, messages }: { model: NowModel; messages: TravelerMessages }) {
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
      asideText={asOfTime ? resultMessages.formatAsOf(asOfTime) : undefined}
    >
      <div className={joinClassNames("grid items-stretch gap-4", isSplit && "lg:grid-cols-[698fr_1046fr]")}>
        {hasCards && (
          <div className={joinClassNames("grid gap-x-4.5 gap-y-4 sm:grid-cols-2", !isSplit && "lg:grid-cols-4")}>
            {model.crowd && (
              <NowCard
                iconName="people"
                iconSizeClassName="h-4.75 w-6.25"
                label={resultMessages.congestionLabel}
                valueText={messages.congestionLevelText[model.crowd.level] ?? model.crowd.level}
                valueClassName={toCongestionTextClassName(model.crowd.level)}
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
                description={toLines(
                  model.air.pm25 && resultMessages.formatFineDust(model.air.pm25),
                  model.air.pm10 && factMessages.formatCoarseDust(model.air.pm10),
                  model.air.station && `${factMessages.stationLabel} ${model.air.station}`,
                  toSourceSentence(model.air.message),
                )}
                sourceText={toSourceText(model.air.measuredTime)}
              />
            )}
            {model.eventCount > 0 && (
              <NowCard
                iconName="sparkles"
                iconSizeClassName="h-4.75 w-6.25"
                label={resultMessages.nearbyEventLabel}
                valueText={resultMessages.formatEventCount(model.eventCount)}
                description={model.firstEventName}
                sourceText={null}
              />
            )}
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
