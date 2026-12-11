import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { formatSeoulClockTime } from "@/core/seoulitFormatters";
import { InlineStatus } from "@/design/components/InlineStatus";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { DirectionsDetails } from "./DirectionsDetails";
import { NowSection } from "./NowSection";
import { FoodCardList, SpotCardRow } from "./PlaceCards";
import { PlaceShortsSection } from "./PlaceShortsSection";
import { RawDataList } from "./RawDataList";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { SafetyCardGrid } from "./SafetyCardGrid";
import { InfoCardGrid, ResultCardSection } from "./ResultCardSection";
import type { ResultSectionContent } from "./toResultSectionContent";

interface ResultSectionsProps {
  place: AnalyzedPlace;
  content: ResultSectionContent;
  isLoading: boolean;
  hasFailed: boolean;
  // 지금 보는 YouTube 영상 ID (다른 쇼츠 목록에서 제외)
  currentVideoId?: string | null;
  messages: TravelerMessages;
}

/** 상세 아래 구역: 지금 > 가볼 만한 곳 > 맛집 > 행사 > 가는 방법 > 편의·안전 > 프로그램 (실제 값이 있는 구역만) */
export function ResultSections({ place, content, isLoading, hasFailed, currentVideoId = null, messages }: ResultSectionsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const { sectionNames } = resultMessages;
  const { nowModel, cards, safetyCards, transitCards, transitFetchedAt, hasTransitHint, availableSectionIds, rawData } = content;

  // 데스크톱 시안에 맞춰 지금 카드 바로 뒤의 가볼 만한 곳에만 간격을 추가한다.
  return (
    <div className="flex flex-col gap-16 lg:[&>#result-now+#result-visit]:mt-25">
      {isLoading && (
        <InlineStatus tone="info" isMuted>
          {messages.nearbyLoadingText}
        </InlineStatus>
      )}
      {hasFailed && <InlineStatus tone="warning">{messages.nearbyErrorText}</InlineStatus>}
      {nowModel && <NowSection model={nowModel} messages={messages} />}
      {cards.spots.length > 0 && (
        <ResultCardSection sectionId="visit" title={resultMessages.nearbySpotsTitle} count={cards.spots.length}>
          <SpotCardRow cards={cards.spots} messages={messages} />
        </ResultCardSection>
      )}
      {cards.restaurants.length > 0 && (
        <ResultCardSection sectionId="food" title={resultMessages.nearbyFoodTitle} count={cards.restaurants.length}>
          <FoodCardList cards={cards.restaurants} messages={messages} />
        </ResultCardSection>
      )}
      {cards.events.length > 0 && (
        <ResultCardSection sectionId="events" title={resultMessages.nearbyCultureTitle} count={cards.events.length}>
          <SpotCardRow cards={cards.events} messages={messages} />
        </ResultCardSection>
      )}
      {availableSectionIds.includes("directions") && (
        <ResultCardSection
          sectionId="directions"
          title={sectionNames.directions}
          asideText={transitFetchedAt !== null ? resultMessages.formatAsOf(formatSeoulClockTime(transitFetchedAt)) : undefined}
        >
          {transitCards.length > 0 && <DirectionsDetails cards={transitCards} messages={messages} />}
          {hasTransitHint && <p className="text-sm text-text-muted">{resultMessages.chooseForTransitText}</p>}
          {place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
        </ResultCardSection>
      )}
      <PlaceShortsSection place={place} currentVideoId={currentVideoId} messages={messages} />
      {safetyCards.length > 0 && (
        <ResultCardSection sectionId="safety" title={sectionNames.safety} asideText={resultMessages.safetyDisclaimerText}>
          <SafetyCardGrid cards={safetyCards} />
        </ResultCardSection>
      )}
      {cards.programs.length > 0 && (
        <ResultCardSection sectionId="programs" title={sectionNames.programs}>
          <InfoCardGrid cards={cards.programs} messages={messages} />
        </ResultCardSection>
      )}
      {/* 지금 상황, 교통, 주변 시설 응답 원본 */}
      <RawDataList data={rawData} messages={messages} />
    </div>
  );
}
