import type { Inspiration } from "@/api/seoulitInspirationApiTypes";

// 알약 라벨에 쓰는 대표 장소 이름 수
const LABEL_PLACE_NAME_COUNT = 2;
const PLACE_NAME_SEPARATOR = " · ";

/** 추천 알약 라벨: 대표 장소 이름 앞 2개를 " · "로 이음 (길이는 화면이 말줄임) */
export function toInspirationLabel(inspiration: Inspiration): string {
  return inspiration.placeNames.slice(0, LABEL_PLACE_NAME_COUNT).join(PLACE_NAME_SEPARATOR);
}
