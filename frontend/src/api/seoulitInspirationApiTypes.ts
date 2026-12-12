/** 홈 추천 (GET /api/inspirations?language=ko): 저장된 인기 쇼츠 결과, 비면 추천 구역을 숨김 */
export interface Inspiration {
  shareId: string;
  // 대표 장소 이름들 (요청한 화면 언어, 공식 확인 장소 먼저)
  placeNames: string[];
  thumbnailUrl: string | null;
  placeCount: number;
}
