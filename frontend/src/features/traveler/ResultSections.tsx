import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { formatSeoulClockTime } from "@/core/seoulitFormatters";
import { InlineStatus } from "@/design/components/InlineStatus";
import { getMcpMessages } from "@/i18n/mcpMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { DirectionsDetails } from "./DirectionsDetails";
import { NowSection } from "./NowSection";
import { FoodCardList, SpotCardRow } from "./PlaceCards";
import { PlaceShortsSection } from "./PlaceShortsSection";
import { RawDataList } from "./RawDataList";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { SafetyCardGrid } from "./SafetyCardGrid";
import { ProgramCardGrid } from "./ProgramCardGrid";
import { ResultCardSection } from "./ResultCardSection";
import type { ResultSectionId } from "./resultSectionIds";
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

/** 상세 아래 구역: 지금 > 가볼 만한 곳 > 맛집 > 행사 > 가는 방법 > 편의·안전 > 프로그램 > 다른 쇼츠 (실제 값이 있는 구역만) */
export function ResultSections({ place, content, isLoading, hasFailed, currentVideoId = null, messages }: ResultSectionsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const { sectionNames } = resultMessages;
  const { nowModel, cards, safetyCards, transitCards, transitFetchedAt, hasTransitHint, availableSectionIds, rawData, mcpToolsBySection } = content;
  // 구역 제목 아래 작은 출처 표시: 그 구역 카드를 채운 MCP 도구
  const toolMarkLabel = getMcpMessages(messages.uiLanguage).toolMarkLabel;
  const toMcpTools = (sectionId: ResultSectionId) => ({ toolNames: mcpToolsBySection[sectionId], label: toolMarkLabel });

  // 시안 구역 간격 164
  return (
    <div className="flex flex-col gap-16 lg:gap-41">
      {isLoading && (
        <InlineStatus tone="info" isMuted>
          {messages.nearbyLoadingText}
        </InlineStatus>
      )}
      {hasFailed && <InlineStatus tone="warning">{messages.nearbyErrorText}</InlineStatus>}
      {nowModel && <NowSection model={nowModel} mcpTools={toMcpTools("now")} messages={messages} />}
      {cards.spots.length > 0 && (
        <ResultCardSection sectionId="visit" mcpTools={toMcpTools("visit")} title={resultMessages.nearbySpotsTitle} count={cards.spots.length}>
          <SpotCardRow cards={cards.spots} messages={messages} isDetailButtonShown />
        </ResultCardSection>
      )}
      {cards.restaurants.length > 0 && (
        <ResultCardSection sectionId="food" mcpTools={toMcpTools("food")} title={resultMessages.nearbyFoodTitle} count={cards.restaurants.length}>
          <FoodCardList cards={cards.restaurants} messages={messages} />
        </ResultCardSection>
      )}
      {cards.events.length > 0 && (
        <ResultCardSection sectionId="events" mcpTools={toMcpTools("events")} title={resultMessages.nearbyCultureTitle} count={cards.events.length}>
          <SpotCardRow cards={cards.events} messages={messages} isDetailButtonShown={false} />
        </ResultCardSection>
      )}
      {availableSectionIds.includes("directions") && (
        <ResultCardSection
          sectionId="directions"
          mcpTools={toMcpTools("directions")}
          title={sectionNames.directions}
          // 조회 전에는 같은 자리에 장소 선택 안내
          asideText={
            transitFetchedAt !== null
              ? resultMessages.formatAsOf(formatSeoulClockTime(transitFetchedAt))
              : hasTransitHint
                ? resultMessages.chooseForTransitText
                : undefined
          }
        >
          {transitCards.length > 0 && <DirectionsDetails cards={transitCards} messages={messages} />}
          {/* 교통 카드가 없을 때만 지도 링크 (있으면 장소 상세의 자세한 정보에 있음) */}
          {transitCards.length === 0 && place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
        </ResultCardSection>
      )}
      {safetyCards.length > 0 && (
        <ResultCardSection sectionId="safety" mcpTools={toMcpTools("safety")} title={sectionNames.safety} asideText={resultMessages.safetyDisclaimerText}>
          <SafetyCardGrid cards={safetyCards} messages={messages} />
        </ResultCardSection>
      )}
      {cards.programs.length > 0 && (
        <ResultCardSection sectionId="programs" mcpTools={toMcpTools("programs")} title={sectionNames.programs} count={cards.programs.length}>
          <ProgramCardGrid cards={cards.programs} messages={messages} />
        </ResultCardSection>
      )}
      <PlaceShortsSection place={place} currentVideoId={currentVideoId} messages={messages} />
      {/* 지금 상황, 교통, 주변 시설 응답 원본 */}
      <div className="lg:-mt-25">
        <RawDataList data={rawData} messages={messages} />
      </div>
    </div>
  );
}
