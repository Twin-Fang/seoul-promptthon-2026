import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 장소 이름 > 지도 검색 주소 (한국어: 카카오 지도, 영어: Google 지도) */
export function toMapSearchUrl(placeName: string, uiLanguage: UiLanguage): string {
  const query = encodeURIComponent(placeName);
  return uiLanguage === "ko"
    ? `https://map.kakao.com/link/search/${query}`
    : `https://www.google.com/maps/search/?api=1&query=${query}`;
}
