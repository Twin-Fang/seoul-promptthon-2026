/** 공식 장소의 추가 값 (get_place, 없는 값은 null) */
export interface OfficialPlaceExtras {
  imageUrl: string | null;
  homepage: string | null;
  phone: string | null;
  closedDays: string | null;
  audience: string | null;
  priceText: string | null;
  isFree: boolean | null;
  startsOn: string | null;
  endsOn: string | null;
  venue: string | null;
  reservationStatus: string | null;
  accessibility: Record<string, string> | null;
  titles: Array<{ language: string; title: string }>;
  // get_place 원본
  raw?: unknown;
}
