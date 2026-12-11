/**
 * 서울 소식 카드 응답 형태 (GET /api/seoul-cards): 분석 대기 중 보여주는 행사·가볼 만한 곳
 */

export type SeoulCardType = "EVENT" | "ATTRACTION";

export interface SeoulCard {
  type: SeoulCardType;
  name: string;
  // 행사 기간 (YYYY-MM-DD, 없으면 null)
  startsOn: string | null;
  endsOn: string | null;
  venue: string | null;
  summary: string | null;
  // 출처가 준 사진 주소 (없으면 null)
  imageUrl: string | null;
  // 누르면 열 행사·장소 웹사이트 (http(s), 없으면 null)
  websiteUrl: string | null;
}
