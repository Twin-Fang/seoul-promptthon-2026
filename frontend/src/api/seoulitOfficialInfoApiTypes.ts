/**
 * 서울관광재단 공식 정보 응답 형태 (GET /api/places/official-info)
 */

// 재단 원문 그대로, 없는 값은 null
export interface OfficialInfo {
  language: string | null;
  title: string | null;
  summary: string | null;
  hours: string | null;
  closedDays: string | null;
  usageFee: string | null;
  address: string | null;
  phone: string | null;
  homepage: string | null;
  // 비짓서울 공식 페이지
  officialPageUrl?: string | null;
  subwayInfo: string | null;
  // 최대 12장
  images: string[];
  description?: string | null;
  categoryPath?: string | null;
  businessDays?: string | null;
  tags?: string[];
  // AI 번역한 값이 하나라도 있는지 ("AI 번역" 표시)
  isTranslated?: boolean;
  // 데이터 서버 응답 원본
  raw?: unknown;
}

export interface OfficialInfoResponse {
  // ok, notFound, unavailable (ok 가 아니면 info 는 null)
  status: string;
  info: OfficialInfo | null;
}
