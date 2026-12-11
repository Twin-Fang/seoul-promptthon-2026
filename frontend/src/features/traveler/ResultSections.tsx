import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { InlineStatus } from "@/design/components/InlineStatus";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { DirectionsDetails } from "./DirectionsDetails";
import { NowSection } from "./NowSection";
import { FoodCardList, SpotCardRow } from "./PlaceCards";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { InfoCardGrid, ResultCardSection } from "./ResultCardSection";
import type { ResultSectionContent } from "./toResultSectionContent";

interface ResultSectionsProps {
  place: AnalyzedPlace;
  content: ResultSectionContent;
  isLoading: boolean;
  hasFailed: boolean;
  messages: TravelerMessages;
}

/** 상세 아래 구역: 지금 > 가볼 만한 곳 > 맛집 > 행사 > 가는 방법 > 편의·안전 > 프로그램 (실제 값이 있는 구역만) */
export function ResultSections({ place, content, isLoading, hasFailed, messages }: ResultSectionsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const { sectionNames } = resultMessages;
  const { nowModel, cards, liveTransit, hasTransitHint, availableSectionIds } = content;

  return (
    <div className="flex flex-col gap-16">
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
        <ResultCardSection sectionId="directions" title={sectionNames.directions}>
          {place.official?.subwayInfo && (
            <p className="text-base whitespace-pre-line text-text">{place.official.subwayInfo}</p>
          )}
          {cards.moves.length > 0 && <InfoCardGrid cards={cards.moves} />}
          {hasTransitHint && <p className="text-sm text-text-muted">{resultMessages.chooseForTransitText}</p>}
          {liveTransit && (
            <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4 *:flex *:flex-col *:gap-2 *:rounded-field *:bg-surface-muted *:p-5">
              <DirectionsDetails transit={liveTransit} messages={messages} />
            </div>
          )}
          {place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
        </ResultCardSection>
      )}
      {cards.safety.length > 0 && (
        <ResultCardSection sectionId="safety" title={sectionNames.safety}>
          <InfoCardGrid cards={cards.safety} />
        </ResultCardSection>
      )}
      {cards.programs.length > 0 && (
        <ResultCardSection sectionId="programs" title={sectionNames.programs}>
          <InfoCardGrid cards={cards.programs} />
        </ResultCardSection>
      )}
    </div>
  );
}
