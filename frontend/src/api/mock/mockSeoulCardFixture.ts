/** 모의 모드 전용: 서울 소식 카드 6장 (행사 4, 가볼 만한 곳 2), 사진은 한 장만 있음 */
import type { SeoulCard } from "../seoulitSeoulCardApiTypes";

export const mockSeoulCards: SeoulCard[] = [
  {
    type: "EVENT",
    name: "서울빛초롱축제",
    startsOn: "2026-11-06",
    endsOn: "2027-01-31",
    venue: "청계천 일대",
    summary: "청계천을 따라 등불이 이어지는 겨울 빛 축제예요.",
    imageUrl: null,
  },
  {
    type: "EVENT",
    name: "광화문마켓",
    startsOn: "2026-12-05",
    endsOn: "2026-12-25",
    venue: "광화문광장",
    summary: "광장에서 열리는 연말 장터예요.",
    imageUrl: null,
  },
  {
    type: "EVENT",
    name: "서울달",
    startsOn: "2026-12-12",
    endsOn: "2026-12-12",
    venue: "상암 하늘공원",
    summary: "기구를 타고 서울을 내려다볼 수 있어요.",
    imageUrl: "/home/hero-palace.jpg",
  },
  {
    type: "EVENT",
    name: "서울라이트 광화문",
    startsOn: "2024-08-23",
    endsOn: "2029-12-30",
    venue: "광화문 일대",
    summary: "밤마다 광화문 일대에 미디어 아트가 펼쳐져요.",
    imageUrl: null,
  },
  {
    type: "ATTRACTION",
    name: "경복궁",
    startsOn: null,
    endsOn: null,
    venue: null,
    summary: "조선의 법궁으로, 근정전과 경회루가 대표적이에요.",
    imageUrl: null,
  },
  {
    type: "ATTRACTION",
    name: "남산서울타워",
    startsOn: null,
    endsOn: null,
    venue: null,
    summary: "남산 정상에서 서울 전경을 한눈에 볼 수 있어요.",
    imageUrl: null,
  },
];
