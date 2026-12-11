import type { NearbyInfo } from "@/api/seoulitApiTypes";
import type { Transit } from "@/api/seoulitLiveInfoApiTypes";

export type TransitKind = "subway" | "bus" | "bike" | "parking";

/** "가는 방법" 카드 1장 (없는 값은 빈 목록·null > 그 요소 생략) */
export interface TransitCard {
  kind: TransitKind;
  // 지하철 노선 번호 (원 배지)
  lineNumbers: string[];
  name: string;
  exitNumber: string | null;
  walkMinutes: number | null;
  distanceMeters: number | null;
  // 실시간 도착·잔여 (왼쪽 설명, 오른쪽 값)
  rows: Array<{ label: string; valueText: string; routeType?: string }>;
  // 실시간 값이 있는 카드만 출처 표시
  isLive: boolean;
  // 값이 숫자뿐인 줄 (주차 대수, 따릉이 대수)
  parkedCount?: number;
  parkingCapacity?: number;
  parkingFee?: string;
  availableBikes?: number;
  bikeCapacity?: number;
}

type Facility = NearbyInfo["facilities"][number];

// 한 카드에 보여 줄 도착 정보 수
const MAXIMUM_ARRIVAL_ROWS = 2;

const emptyCard = (kind: TransitKind, name: string): TransitCard => ({
  kind,
  lineNumbers: [],
  name,
  exitNumber: null,
  walkMinutes: null,
  distanceMeters: null,
  rows: [],
  isLive: false,
});

/** 역 이름 비교용: 공백, "역", "Station" 제거 */
const toStationKey = (name: string) => name.replace(/station|역|\s/gi, "").toLowerCase();

/** "1호선", "Line 3", "3" > "3" (1~9호선만) */
const toLineNumber = (line: string | null) => line?.match(/^(?:Line\s*)?([1-9])(?:호선)?$/i)?.[1] ?? null;

/** 재단 지하철 안내 첫 줄 > 노선, 역 이름, 출구 (모양이 다르면 원문을 이름으로) */
export function parseSubwayInfo(subwayInfo: string) {
  const text = subwayInfo.split("\n")[0].replace(/\s+/g, " ").trim();
  const matched =
    text.match(/^((?:[1-9]호선[,·/ ]*)+)\s*(\S+?역)(?:\s*(\d+)번\s*출구)?/) ??
    text.match(/^(?:Subway )?Lines? ([1-9](?:\s*[,/]\s*[1-9])*)\s+(.+? Station)(?:\s*,?\s*Exit (\d+))?/i);
  if (!matched) {
    return { lineNumbers: [], name: text, exitNumber: null };
  }
  return { lineNumbers: matched[1].match(/[1-9]/g) ?? [], name: matched[2], exitNumber: matched[3] ?? null };
}

/** 실시간 교통 + 주변 시설 + 재단 지하철 안내 > 카드 (지하철, 버스, 따릉이, 주차장 순) */
export function toTransitCards(
  transit: Transit | null,
  facilities: Facility[],
  subwayInfo: string | null,
): TransitCard[] {
  const parsedSubway = subwayInfo ? parseSubwayInfo(subwayInfo) : null;
  const official = parsedSubway?.name ? parsedSubway : null;
  const facilitiesOfType = (type: Facility["type"]) => facilities.filter((facility) => facility.type === type);
  // 실시간 카드에 같은 곳의 도보 시간 붙이기
  const withFacility = (card: TransitCard, facility: Facility | undefined): TransitCard =>
    facility ? { ...card, walkMinutes: facility.walkMinutes, distanceMeters: facility.distanceMeters } : card;

  // 지하철: 역마다 1장 (노선 모음, 도착 2건)
  const subwayByStation = new Map<string, TransitCard>();
  for (const arrival of transit?.subwayArrivals ?? []) {
    const key = toStationKey(arrival.station);
    const card = subwayByStation.get(key) ?? { ...emptyCard("subway", arrival.station), isLive: true };
    const lineNumber = toLineNumber(arrival.line);
    if (lineNumber && !card.lineNumbers.includes(lineNumber)) card.lineNumbers.push(lineNumber);
    if (arrival.message && card.rows.length < MAXIMUM_ARRIVAL_ROWS) {
      card.rows.push({ label: arrival.direction ?? "", valueText: arrival.message });
    }
    subwayByStation.set(key, card);
  }
  const subwayFacilities = facilitiesOfType("subway");
  const isSameStation = (first: string, second: string) =>
    toStationKey(first).startsWith(toStationKey(second)) || toStationKey(second).startsWith(toStationKey(first));
  const liveSubways = [...subwayByStation.values()].map((card) =>
    withFacility(card, subwayFacilities.find((facility) => isSameStation(facility.name, card.name))),
  );
  const otherSubways = subwayFacilities
    .filter((facility) => !liveSubways.some((card) => isSameStation(facility.name, card.name)))
    .map((facility) => withFacility(emptyCard("subway", facility.name), facility));
  let subways = [...liveSubways, ...otherSubways];
  // 재단 안내의 출구·노선은 같은 역 카드에, 같은 역이 없으면 맨 앞에 추가
  if (official) {
    const matchedIndex = subways.findIndex((card) => isSameStation(card.name, official.name));
    if (matchedIndex >= 0) {
      const card = subways[matchedIndex];
      subways = [{
        ...card,
        exitNumber: official.exitNumber,
        lineNumbers: card.lineNumbers.length > 0 ? card.lineNumbers : official.lineNumbers,
      }, ...subways.filter((_, index) => index !== matchedIndex)];
    } else {
      subways = [{ ...emptyCard("subway", official.name), ...official }, ...subways];
    }
  }

  const liveBuses = (transit?.busStops ?? []).map((stop) => ({
    ...withFacility(emptyCard("bus", stop.name), facilitiesOfType("bus").find(({ name }) => name === stop.name)),
    distanceMeters: stop.distanceMeters,
    rows: stop.arrivals
      .flatMap((arrival) => arrival.firstArrival ? [{
        label: arrival.route,
        valueText: arrival.firstArrival,
        routeType: arrival.routeType?.trim() || undefined,
      }] : [])
      .slice(0, MAXIMUM_ARRIVAL_ROWS),
    isLive: stop.arrivals.some((arrival) => Boolean(arrival.firstArrival)),
  }));
  const liveBikes = (transit?.bikeStations ?? []).map((station) => ({
    ...withFacility(emptyCard("bike", station.name), facilitiesOfType("bike").find(({ name }) => name === station.name)),
    distanceMeters: station.distanceMeters,
    availableBikes: station.availableBikes ?? undefined,
    bikeCapacity: station.totalRacks ?? undefined,
    isLive: station.availableBikes != null,
  }));
  // 실시간 목록이 없는 수단만 주변 시설로 채움
  const toFacilityCards = (type: "bus" | "bike") =>
    facilitiesOfType(type).map((facility) => withFacility(emptyCard(type, facility.name), facility));
  const parkings = (transit?.parkingLots ?? []).map((lot) => ({
    ...emptyCard("parking", lot.name),
    distanceMeters: lot.distanceMeters ?? null,
    walkMinutes: lot.walkMinutes ?? null,
    parkedCount: lot.parkedCount ?? undefined,
    parkingCapacity: lot.capacity ?? undefined,
    parkingFee: lot.feeText?.trim() || undefined,
    isLive: lot.parkedCount != null,
  }));

  // 시안의 한 행에서 교통 수단마다 가장 가까운 카드 한 장을 보여 준다.
  return [
    subways[0],
    liveBuses[0] ?? toFacilityCards("bus")[0],
    liveBikes[0] ?? toFacilityCards("bike")[0],
    parkings[0],
  ].filter((card): card is TransitCard => card !== undefined && Boolean(card.name.trim()));
}
