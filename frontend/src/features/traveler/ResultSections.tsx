import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { ExampleTag } from "@/design/components/ExampleTag";
import { InlineStatus } from "@/design/components/InlineStatus";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { DirectionsDetails } from "./DirectionsDetails";
import { NowSection } from "./NowSection";
import { FoodCardList, SpotCardRow } from "./PlaceCards";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { getResultExamples, type ExampleCard } from "./resultExamples";
import { InfoCardGrid, ResultCardSection } from "./ResultCardSection";
import { toNowModel } from "./toNowModel";
import { toResultCards } from "./toResultCards";
import type { PlaceInfo } from "./usePlaceInfo";
import { withNowExamples } from "./withNowExamples";

interface ResultSectionsProps {
  place: AnalyzedPlace;
  placeInfo: PlaceInfo;
  messages: TravelerMessages;
}

/** 상세 아래 구역: 지금 > 가볼 만한 곳 > 맛집 > 행사 > 가는 방법 > 편의·안전 > 프로그램 > 다른 쇼츠 (실제 값 우선, 없으면 예시) */
export function ResultSections({ place, placeInfo, messages }: ResultSectionsProps) {
  const { nearbyInfo, cityNow, transit, isTransitRequested, isLoading, hasFailed } = placeInfo;
  const resultMessages = getResultMessages(messages.uiLanguage);
  const { sectionNames, exampleLabel } = resultMessages;
  const examples = getResultExamples(messages.uiLanguage);
  const nowModel = withNowExamples(toNowModel(cityNow, place.realtime, nearbyInfo), examples.cityNow);
  const realCards = toResultCards(nearbyInfo, cityNow, sectionNames, messages);
  // 실제 가게가 있으면 그것, 없으면 조회가 끝난 뒤 예시
  const foodCards = realCards.restaurants.length > 0 || isLoading ? realCards.restaurants : examples.restaurants;
  const hasLiveTransit = transit?.status === "ok";

  // 실제 카드가 있으면 그것, 없으면 조회가 끝난 뒤 예시
  const cardSection = (
    sectionId: "safety",
    cards: ExampleCard[],
    fallbackCards: ExampleCard[],
  ) => (
    <ResultCardSection
      sectionId={sectionId}
      title={sectionNames[sectionId]}
      exampleLabel={cards.length === 0 && !isLoading ? exampleLabel : null}
    >
      <InfoCardGrid cards={cards.length > 0 || isLoading ? cards : fallbackCards} />
    </ResultCardSection>
  );

  return (
    <div className="flex flex-col gap-16">
      {isLoading && (
        <InlineStatus tone="info" isMuted>
          {messages.nearbyLoadingText}
        </InlineStatus>
      )}
      {hasFailed && <InlineStatus tone="warning">{messages.nearbyErrorText}</InlineStatus>}
      <NowSection model={nowModel} messages={messages} />
      <ResultCardSection
        sectionId="visit"
        title={resultMessages.nearbySpotsTitle}
        count={examples.nearbySpots.length}
        exampleLabel={exampleLabel}
      >
        <SpotCardRow cards={examples.nearbySpots} messages={messages} />
      </ResultCardSection>
      <ResultCardSection
        sectionId="food"
        title={resultMessages.nearbyFoodTitle}
        count={isLoading ? undefined : foodCards.length}
        exampleLabel={realCards.restaurants.length === 0 && !isLoading ? exampleLabel : null}
      >
        <FoodCardList cards={foodCards} messages={messages} />
      </ResultCardSection>
      {/* 행사는 실제 값만: 없으면 구역을 숨김 */}
      {realCards.events.length > 0 && (
        <ResultCardSection
          sectionId="events"
          title={resultMessages.nearbyCultureTitle}
          count={realCards.events.length}
          exampleLabel={null}
        >
          <SpotCardRow cards={realCards.events} messages={messages} />
        </ResultCardSection>
      )}
      <ResultCardSection
        sectionId="directions"
        title={sectionNames.directions}
        exampleLabel={null}
      >
        {place.official?.subwayInfo && (
          <p className="text-base whitespace-pre-line text-text">{place.official.subwayInfo}</p>
        )}
        {realCards.moves.length > 0 && <InfoCardGrid cards={realCards.moves} />}
        {!isTransitRequested && <p className="text-sm text-text-muted">{resultMessages.chooseForTransitText}</p>}
        {isTransitRequested && !hasLiveTransit && !isLoading && (
          <p>
            <ExampleTag label={exampleLabel} />
          </p>
        )}
        <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4 *:flex *:flex-col *:gap-2 *:rounded-field *:bg-surface-muted *:p-5">
          {isTransitRequested && (hasLiveTransit || !isLoading) && (
            <DirectionsDetails transit={hasLiveTransit ? transit : examples.transit} messages={messages} />
          )}
        </div>
        {place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
      </ResultCardSection>
      {cardSection("safety", realCards.safety, examples.safety)}
      <ResultCardSection sectionId="programs" title={sectionNames.programs} exampleLabel={exampleLabel}>
        <InfoCardGrid cards={examples.programs} />
      </ResultCardSection>
      <ResultCardSection sectionId="shorts" title={sectionNames.shorts} exampleLabel={exampleLabel}>
        <InfoCardGrid cards={examples.shorts} visual="tall" />
      </ResultCardSection>
    </div>
  );
}
