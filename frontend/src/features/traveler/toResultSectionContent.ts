import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { Transit } from "@/api/seoulitLiveInfoApiTypes";
import { formatDistance } from "@/core/seoulitFormatters";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { RESULT_SECTION_IDS, type ResultSectionId } from "./resultSectionIds";
import { toSectionMcpTools } from "./mcpToolSources";
import { toNowModel } from "./toNowModel";
import { toResultCards } from "./toResultCards";
import { toSafetyCards } from "./toSafetyCards";
import { toTransitCards } from "./toTransitCards";
import type { PlaceInfo } from "./usePlaceInfo";

// 그릴 줄이 하나라도 있는 교통 응답
const hasTransitLine = (transit: Transit) =>
  [
    transit.subwayArrivals,
    transit.busStops?.flatMap((stop) => stop.arrivals),
    transit.parkingLots,
    transit.bikeStations,
  ].some((lines) => (lines?.length ?? 0) > 0);

/** 상세 아래 구역에 그릴 실제 값과, 값이 있는 구역 목록 (메뉴와 본문이 함께 씀) */
export function toResultSectionContent(
  place: AnalyzedPlace,
  placeInfo: PlaceInfo,
  messages: TravelerMessages,
  // 재단 공식 정보의 지하철 안내 (출구 포함, 없으면 null)
  foundationSubwayInfo: string | null = null,
) {
  const { nearbyInfo, cityNow, nowGuide, transit, hasPoint, isTransitRequested } = placeInfo;
  const nowModel = toNowModel(cityNow, place.realtime, nearbyInfo, {
    nowGuide,
    todayText: getResultMessages(messages.uiLanguage).todayText,
  });
  const cards = toResultCards(
    nearbyInfo,
    cityNow,
    { ...getResultMessages(messages.uiLanguage).sectionNames, free: getResultMessages(messages.uiLanguage).freeText, paid: getPlaceFactMessages(messages.uiLanguage).paidLabel },
    messages,
    [place.displayName, place.nameOriginal, place.official?.title ?? ""],
  );
  const safetyCards = toSafetyCards(
    nearbyInfo?.facilities ?? [],
    messages,
    getResultMessages(messages.uiLanguage).facilitySourceText,
    { formatDistance, labels: getPlaceFactMessages(messages.uiLanguage) },
  );
  const liveTransit = isTransitRequested && transit?.status === "ok" && hasTransitLine(transit) ? transit : null;
  const transitCards = toTransitCards(liveTransit, nearbyInfo?.facilities ?? [], foundationSubwayInfo ?? place.official?.subwayInfo ?? null);
  const transitFetchedAt = liveTransit ? placeInfo.transitFetchedAt : null;
  // 장소를 아직 누르지 않음 > 누르면 교통이 나온다는 안내
  const hasTransitHint = hasPoint && !isTransitRequested;
  const hasContentById: Record<ResultSectionId, boolean> = {
    now: nowModel !== null,
    visit: cards.spots.length > 0,
    food: cards.restaurants.length > 0,
    events: cards.events.length > 0,
    directions: transitCards.length > 0 || Boolean(place.mapLinks) || hasTransitHint,
    safety: safetyCards.length > 0,
    programs: cards.programs.length > 0,
  };
  const rawData = {
    cityNow,
    transit,
    facilities: nearbyInfo?.facilities.map((facility) => facility.raw ?? facility),
  };
  const mcpToolsBySection = toSectionMcpTools({
    hasCityNow: cityNow !== null,
    hasLiveTransit: liveTransit !== null,
    hasNearbyEvents: cards.events.some((card) => card.place !== undefined),
    hasCityNowEvents: cards.events.some((card) => card.place === undefined),
  });
  return {
    rawData,
    mcpToolsBySection,
    nowModel,
    cards,
    safetyCards,
    transitCards,
    transitFetchedAt,
    hasTransitHint,
    availableSectionIds: RESULT_SECTION_IDS.filter((sectionId) => hasContentById[sectionId]),
  };
}

export type ResultSectionContent = ReturnType<typeof toResultSectionContent>;
