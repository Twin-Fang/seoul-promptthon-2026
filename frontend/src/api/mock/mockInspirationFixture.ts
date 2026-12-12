import type { Inspiration } from "../seoulitInspirationApiTypes";

const koreanPlaceNames = [
  ["창덕궁", "광장시장"],
  ["북촌 한옥마을", "인사동"],
  ["성수동 카페거리", "서울숲", "뚝섬"],
];
const englishPlaceNames = [
  ["Changdeokgung", "Gwangjang Market"],
  ["Bukchon Hanok Village", "Insadong"],
  ["Seongsu-dong Cafe Street", "Seoul Forest", "Ttukseom"],
];

/** 홈 추천 모의 응답: 요청 언어의 이름 (누르면 모의 공유 결과로 이동, ko 외는 영어) */
export function buildMockInspirations(language: string): Inspiration[] {
  const placeNamesList = language === "ko" ? koreanPlaceNames : englishPlaceNames;
  return placeNamesList.map((placeNames, index) => ({
    shareId: `mockInspiration${index + 1}`,
    placeNames,
    thumbnailUrl: null,
    placeCount: placeNames.length + 1,
  }));
}
