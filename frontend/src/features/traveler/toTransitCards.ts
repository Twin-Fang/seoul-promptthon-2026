import type { NearbyInfo } from "@/api/seoulitApiTypes";
import type { Transit } from "@/api/seoulitLiveInfoApiTypes";

export type TransitKind = "subway" | "bus" | "bike" | "parking";

/** "가는 방법" 카드 1장 (없는 값은 빈 목록·null > 그 요소 생략, 지하철·버스 실시간 도착정보는 담지 않음) */
export interface TransitCard {
  kind: TransitKind;
  // 지하철 노선 번호 (원 배지)
  lineNumbers: string[];
  name: string;
  exitNumber: string | null;
  walkMinutes: number | null;
  distanceMeters: number | null;
  // 실시간 도착정보의 한국어 역 이름 (번역 이름과 달라도 같은 역 카드끼리 짝짓기 위함)
  koreanStationName?: string;
  // 숫자가 아닌 노선 이름 (예: 경의중앙선)
  lineNames?: string[];
  stopNumber?: string;
  address?: string;
  // 재단 안내의 출구까지 거리
  exitDistanceMeters?: number;
  // 실시간 값이 있는 카드 (따릉이 대수, 주차 대수만)
  isLive: boolean;
  // 재단 지하철 안내에서 온 카드 (출처: 재단 공식 정보, 주변 시설은 서울시 자료라 해당 없음)
  isFoundationSource: boolean;
  // 값이 숫자뿐인 줄 (주차 대수, 따릉이 대수)
  parkedCount?: number;
  parkingCapacity?: number;
  parkingFee?: string;
  availableBikes?: number;
  bikeCapacity?: number;
}

type Facility = NearbyInfo["facilities"][number];

/** 시설 이름 > 화면 언어로 번역된 이름 우선 ("번역 (한국어 이름)", 비교·짝짓기는 계속 name 으로) */
const toFacilityName = (facility: Facility) => facility.displayName || facility.name;

const emptyCard = (kind: TransitKind, name: string): TransitCard => ({
  kind,
  lineNumbers: [],
  name,
  exitNumber: null,
  walkMinutes: null,
  distanceMeters: null,
  isLive: false,
  isFoundationSource: false,
});

/** 역 이름 비교용: 공백, "역", "Station" 제거 */
const toStationKey = (name: string) => name.replace(/station|역|\s/gi, "").toLowerCase();

/** "1호선", "Line 3", "3号線", "Línea 2", "3" > "3" (1~9호선만, 번호 앞뒤는 화면 언어별 "호선" 낱말) */
export const toLineNumber = (line: string | null) => line?.match(/^[^\d]{0,12}?([1-9])[^\d]{0,4}$/)?.[1] ?? null;

/** 재단 지하철 안내 첫 줄 > 노선, 역 이름, 출구, 거리 (모양이 다르면 원문을 이름으로) */
export function parseSubwayInfo(subwayInfo: string): {
  lineNumbers: string[];
  lineNames?: string[];
  name: string;
  exitNumber: string | null;
  distanceMeters: number | null;
} {
  const text = subwayInfo.split("\n")[0].replace(/\s+/g, " ").trim();
  // "역이름 (1호선, 5호선) 202m" 모양: 노선은 괄호 안(화면 언어 표기, 번호 없는 노선 이름 포함), 거리는 끝
  const trailing = text.match(/^(.+?)\s*\(([^()]+)\)\s*(\d+)\s*m$/);
  const trailingLines = trailing ? trailing[2].split(/[,·/]/).map((line) => line.trim()).filter(Boolean) : [];
  const trailingLineNumbers = trailingLines.map(toLineNumber).filter((lineNumber) => lineNumber !== null);
  if (trailing && trailingLineNumbers.length > 0) {
    const lineNames = trailingLines.filter((line) => toLineNumber(line) === null);
    return {
      lineNumbers: trailingLineNumbers,
      ...(lineNames.length > 0 && { lineNames }),
      name: trailing[1],
      exitNumber: null,
      distanceMeters: Number(trailing[3]),
    };
  }
  // "지하철 1호선 종로5가역 8번 출구,  62m" 모양: 머리말 "지하철", 거리는 쉼표 뒤
  const matched =
    text.match(/^(?:지하철 )?((?:[1-9](?:호선)?[,·/ ]*)+)\s*([^\d\s]\S*?역)(?:\s*(\d+)번\s*출구)?/) ??
    text.match(/^(?:Subway )?Lines? ([1-9](?:\s*[,/]\s*[1-9])*)\s+(.+? Station)(?:\s*,?\s*Exit (\d+))?/i);
  if (!matched) {
    return { lineNumbers: [], name: text, exitNumber: null, distanceMeters: null };
  }
  const distance = text.match(/,\s*(\d+)\s*m$/);
  return {
    lineNumbers: matched[1].match(/[1-9]/g) ?? [],
    name: matched[2],
    exitNumber: matched[3] ?? null,
    distanceMeters: distance ? Number(distance[1]) : null,
  };
}

/** 따릉이 대여소 이름 앞 번호("453. ") 제거 */
/** 현재 값이 전체보다 크면 원본 데이터 오류라 전체 수치를 숨김 (예: 40대 / 25대 > 40대) */
export const toValidCapacity = (currentCount: number | null | undefined, capacity: number | null | undefined): number | undefined =>
  capacity == null || (currentCount != null && currentCount > capacity) ? undefined : capacity;

const toBikeStationDisplayName = (name: string) => name.replace(/^\d+\.\s*/, "");

/** 주변 시설 > 카드 값 (이름, 거리, 노선, 정류장 번호, 따릉이 대수) */
function toFacilityValues(facility: Facility): Partial<TransitCard> {
  const lines = facility.attributes?.lines ?? [];
  return {
    walkMinutes: facility.walkMinutes,
    distanceMeters: facility.distanceMeters,
    lineNumbers: lines.map(toLineNumber).filter((lineNumber) => lineNumber !== null),
    lineNames: lines.filter((line) => toLineNumber(line) === null),
    stopNumber: facility.attributes?.stopNumber ?? undefined,
    address: facility.address ?? undefined,
    availableBikes: facility.attributes?.availableBikes ?? undefined,
    bikeCapacity: toValidCapacity(facility.attributes?.availableBikes, facility.attributes?.totalRacks),
  };
}

// 정규화한 이름이 같을 때만 같은 역 (접두어 비교는 서울역·서울숲을 섞음)
const isSameStation = (first: string, second: string) => toStationKey(first) === toStationKey(second);

/** 시설 이름이 실시간 카드와 같은 역인지 (번역 이름 또는 한국어 원래 이름이 같으면) */
const isSameStationCard = (facilityName: string, card: TransitCard) =>
  isSameStation(facilityName, card.name) || (card.koreanStationName !== undefined && isSameStation(facilityName, card.koreanStationName));

/** 재단 안내의 줄마다 출구·노선을 같은 역 카드에, 같은 역이 없으면 맨 앞에 추가 */
function mergeOfficialSubways(subways: TransitCard[], subwayInfo: string | null): TransitCard[] {
  const lines = (subwayInfo ?? "").split("\n").filter((line) => line.trim());
  // 첫 줄이 맨 앞에 오도록 뒤에서부터
  return lines.reverse().reduce((cards, line) => {
    const official = parseSubwayInfo(line);
    const exitDistanceMeters = official.exitNumber ? (official.distanceMeters ?? undefined) : undefined;
    const matchedIndex = cards.findIndex((card) => isSameStation(card.name, official.name) || (card.koreanStationName !== undefined && isSameStation(card.koreanStationName, official.name)));
    if (matchedIndex < 0) {
      const distanceMeters = official.exitNumber ? null : official.distanceMeters;
      return [{ ...emptyCard("subway", official.name), ...official, distanceMeters, exitDistanceMeters, isFoundationSource: true }, ...cards];
    }
    const card = cards[matchedIndex];
    return [{
      ...card,
      exitNumber: official.exitNumber,
      exitDistanceMeters,
      distanceMeters: card.distanceMeters ?? official.distanceMeters,
      lineNumbers: card.lineNumbers.length > 0 ? card.lineNumbers : official.lineNumbers,
      lineNames: card.lineNames?.length ? card.lineNames : official.lineNames,
    }, ...cards.filter((_, index) => index !== matchedIndex)];
  }, subways);
}

/** 교통 정보 + 주변 시설 + 재단 지하철 안내 > 카드 전부 (수단별 첫 장: 지하철, 버스, 따릉이, 주차장 > 나머지) */
export function toTransitCards(
  transit: Transit | null,
  facilities: Facility[],
  subwayInfo: string | null,
): TransitCard[] {
  const facilitiesOfType = (type: Facility["type"]) => facilities.filter((facility) => facility.type === type);
  // 실시간 카드에 같은 곳의 시설 값 붙이기 (실시간 값이 우선)
  const withFacility = (card: TransitCard, facility: Facility | undefined): TransitCard => {
    if (!facility) return card;
    const values = toFacilityValues(facility);
    const lineNumbers = card.lineNumbers.length > 0 ? card.lineNumbers : (values.lineNumbers ?? []);
    return { ...card, ...values, lineNumbers };
  };
  // 주변 시설은 데이터 서버가 서울 열린데이터광장에서 모은 값이라 재단 출처로 표시하지 않음
  const toFacilityCard = (type: "subway" | "bus" | "bike", facility: Facility): TransitCard =>
    withFacility(emptyCard(type, type === "bike" ? toBikeStationDisplayName(toFacilityName(facility)) : toFacilityName(facility)), facility);

  // 지하철: 역마다 1장 (노선 모음, 도착정보는 쓰지 않음)
  const subwayByStation = new Map<string, TransitCard>();
  for (const arrival of transit?.subwayArrivals ?? []) {
    const key = toStationKey(arrival.station);
    // 이름은 화면 언어 역 이름 우선 (같은 역 비교는 한국어 원래 이름과 번역 이름 둘 다)
    const card = subwayByStation.get(key) ?? { ...emptyCard("subway", arrival.displayStation || arrival.station), koreanStationName: arrival.station };
    const lineNumber = toLineNumber(arrival.line);
    if (lineNumber && !card.lineNumbers.includes(lineNumber)) card.lineNumbers.push(lineNumber);
    subwayByStation.set(key, card);
  }
  const subwayFacilities = facilitiesOfType("subway");
  const liveSubways = [...subwayByStation.values()].map((card) =>
    withFacility(card, subwayFacilities.find((facility) => isSameStationCard(facility.name, card))),
  );
  const otherSubways = subwayFacilities
    .filter((facility) => !liveSubways.some((card) => isSameStationCard(facility.name, card)))
    .map((facility) => toFacilityCard("subway", facility));
  const subways = mergeOfficialSubways([...liveSubways, ...otherSubways], subwayInfo);

  const busStops = transit?.busStops ?? [];
  const liveBuses = busStops.map((stop) => ({
    ...withFacility(emptyCard("bus", stop.displayName || stop.name), facilitiesOfType("bus").find(({ name }) => name === stop.name)),
    distanceMeters: stop.distanceMeters,
    stopNumber: stop.stopNumber ?? undefined,
  }));
  const bikeStations = transit?.bikeStations ?? [];
  const liveBikes = bikeStations.map((station) => ({
    ...withFacility(emptyCard("bike", toBikeStationDisplayName(station.displayName || station.name)), facilitiesOfType("bike").find(({ name }) => name === station.name)),
    distanceMeters: station.distanceMeters,
    availableBikes: station.availableBikes ?? undefined,
    bikeCapacity: toValidCapacity(station.availableBikes, station.totalRacks),
    isLive: station.availableBikes != null,
  }));
  // 실시간 목록에 없는 주변 시설도 카드로
  const toOtherCards = (type: "bus" | "bike", liveNames: string[]) =>
    facilitiesOfType(type)
      .filter((facility) => !liveNames.includes(facility.name))
      .map((facility) => toFacilityCard(type, facility));
  const buses = [...liveBuses, ...toOtherCards("bus", busStops.map(({ name }) => name))];
  const bikes = [...liveBikes, ...toOtherCards("bike", bikeStations.map(({ name }) => name))];
  const parkings = (transit?.parkingLots ?? []).map((lot) => ({
    ...emptyCard("parking", lot.displayName || lot.name),
    distanceMeters: lot.distanceMeters ?? null,
    walkMinutes: lot.walkMinutes ?? null,
    parkedCount: lot.parkedCount ?? undefined,
    parkingCapacity: toValidCapacity(lot.parkedCount, lot.capacity),
    parkingFee: lot.feeText?.trim() || undefined,
    address: lot.address ?? undefined,
    isLive: lot.parkedCount != null,
  }));

  const groups = [subways, buses, bikes, parkings];
  return [...groups.flatMap((group) => group.slice(0, 1)), ...groups.flatMap((group) => group.slice(1))]
    .filter((card) => Boolean(card.name.trim()));
}

// 첫 줄에 바로 보이는 수단별 최대 카드 수 (지하철 2, 버스 1, 따릉이 1: 데스크톱 4열 한 줄)
const MAXIMUM_PRIMARY_CARD_COUNT_BY_KIND: Record<TransitKind, number> = { subway: 2, bus: 1, bike: 1, parking: 0 };

/** 카드 전부 > 첫 줄 대표 카드 / "더 보기"로 접을 카드 (가까운 순 유지, 대표가 하나도 없으면 첫 카드를 대표로) */
export function splitTransitCards(cards: TransitCard[]): { primaryCards: TransitCard[]; foldedCards: TransitCard[] } {
  const shownCountByKind: Record<TransitKind, number> = { subway: 0, bus: 0, bike: 0, parking: 0 };
  const isPrimary = cards.map((card) => {
    if (shownCountByKind[card.kind] >= MAXIMUM_PRIMARY_CARD_COUNT_BY_KIND[card.kind]) return false;
    shownCountByKind[card.kind] += 1;
    return true;
  });
  // 대표가 없으면(주차장만 있는 경우) 첫 카드를 대표로
  if (cards.length > 0 && !isPrimary.includes(true)) isPrimary[0] = true;
  const kindOrder: TransitKind[] = ["subway", "bus", "bike", "parking"];
  const primaryCards = cards
    .filter((_, index) => isPrimary[index])
    .sort((first, second) => kindOrder.indexOf(first.kind) - kindOrder.indexOf(second.kind));
  return { primaryCards, foldedCards: cards.filter((_, index) => !isPrimary[index]) };
}
