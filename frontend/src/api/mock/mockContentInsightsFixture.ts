/**
 * 모의 콘텐츠 분석 그래프 값 (개발 도구): 막대그래프 8곳, 언어 비율, 장소 상태 비율
 */
import type { ContentInsights } from "../seoulitOperatorApiTypes";

export const mockContentInsights: ContentInsights = {
  topViewedPlaces: [
    { placeKey: "mock:salt-bread", displayName: "달빛 소금빵 연구소", viewShare: 701442, videoCount: 12, languageCount: 3, isRegistered: false },
    { placeKey: "mock:gwangjang", displayName: "광장시장 순희네 빈대떡", viewShare: 410220, videoCount: 6, languageCount: 2, isRegistered: false },
    { placeKey: "mock:bukchon", displayName: "북촌 한옥마을", viewShare: 188500, videoCount: 7, languageCount: 2, isRegistered: true },
    { placeKey: "mock:myeongdong", displayName: "명동교자", viewShare: 96300, videoCount: 5, languageCount: 2, isRegistered: true },
    { placeKey: "mock:seongsu", displayName: "성수 연방", viewShare: 31800, videoCount: 5, languageCount: 2, isRegistered: false },
    { placeKey: "mock:namdaemun", displayName: "남대문시장", viewShare: 9400, videoCount: 4, languageCount: 2, isRegistered: true },
    { placeKey: "mock:yeonhui", displayName: "연희동 작은 베이커리", viewShare: 2100, videoCount: 2, languageCount: 2, isRegistered: false },
    { placeKey: "mock:sunset", displayName: "Seoul Sunset Rooftop", viewShare: 640, videoCount: 2, languageCount: 1, isRegistered: false },
  ],
  languageRatios: [
    { code: "ja", count: 66, ratio: 0.31 },
    { code: "en", count: 58, ratio: 0.27 },
    { code: "zh", count: 41, ratio: 0.19 },
    { code: "ko", count: 28, ratio: 0.13 },
    { code: "es", count: 12, ratio: 0.06 },
    { code: "other", count: 9, ratio: 0.04 },
  ],
  placeStatusRatios: [
    { code: "CONFIRMED", count: 48, ratio: 0.48 },
    { code: "NEEDS_TRANSLATION", count: 18, ratio: 0.18 },
    { code: "NOT_REGISTERED", count: 24, ratio: 0.24 },
    { code: "NEEDS_VERIFICATION", count: 10, ratio: 0.1 },
  ],
};
