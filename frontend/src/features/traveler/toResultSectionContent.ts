import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { Transit } from "@/api/seoulitLiveInfoApiTypes";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { RESULT_SECTION_IDS, type ResultSectionId } from "./resultSectionIds";
import { toNowModel } from "./toNowModel";
import { toResultCards } from "./toResultCards";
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
export function toResultSectionContent(place: AnalyzedPlace, placeInfo: PlaceInfo, messages: TravelerMessages) {
  const { nearbyInfo, cityNow, transit, hasPoint, isTransitRequested } = placeInfo;
  const nowModel = toNowModel(cityNow, place.realtime, nearbyInfo);
  const cards = toResultCards(
    nearbyInfo,
    cityNow,
    { ...getResultMessages(messages.uiLanguage).sectionNames, free: getResultMessages(messages.uiLanguage).freeText },
    messages,
    [place.displayName, place.nameOriginal, place.official?.title ?? ""],
  );
  const liveTransit = isTransitRequested && transit?.status === "ok" && hasTransitLine(transit) ? transit : null;
  // 장소를 아직 누르지 않음 > 누르면 교통이 나온다는 안내
  const hasTransitHint = hasPoint && !isTransitRequested;
  const hasContentById: Record<ResultSectionId, boolean> = {
    now: nowModel !== null,
    visit: cards.spots.length > 0,
    food: cards.restaurants.length > 0,
    events: cards.events.length > 0,
    directions:
      Boolean(place.official?.subwayInfo) ||
      Boolean(place.mapLinks) ||
      cards.moves.length > 0 ||
      liveTransit !== null ||
      hasTransitHint,
    safety: cards.safety.length > 0,
    programs: cards.programs.length > 0,
  };
  return {
    nowModel,
    cards,
    liveTransit,
    hasTransitHint,
    availableSectionIds: RESULT_SECTION_IDS.filter((sectionId) => hasContentById[sectionId]),
  };
}

export type ResultSectionContent = ReturnType<typeof toResultSectionContent>;
