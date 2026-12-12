import type { OfficialPlace } from "@/api/seoulitApiTypes";
import type { UiLanguage } from "@/core/uiLanguages";

const HANGUL_PATTERN = /[ᄀ-ᇿㄱ-ㆎ가-힣]/;

/** 글에 한글이 있는지 */
export const containsHangul = (text: string | null | undefined): boolean => !!text && HANGUL_PATTERN.test(text);

/** 화면 언어가 한국어가 아닌데 공식 정보의 글(소개, 주소, 지하철, 운영시간, 휴무 등)에 한글이 남았는지 (번역 대기·실패) */
export function hasKoreanOfficialText(official: OfficialPlace, uiLanguage: UiLanguage): boolean {
  if (uiLanguage === "ko") {
    return false;
  }
  const { extras } = official;
  return [
    official.summary,
    official.address,
    official.subwayInfo,
    official.operatingHours,
    extras?.closedDays,
    extras?.priceText,
    extras?.venue,
    extras?.audience,
    extras?.reservationStatus,
  ].some(containsHangul);
}
