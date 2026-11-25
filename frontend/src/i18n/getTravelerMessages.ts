import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { TravelerMessages } from "./TravelerMessages";
import { travelerMessagesEnglish } from "./travelerMessagesEnglish";
import { travelerMessagesKorean } from "./travelerMessagesKorean";

const travelerMessagesByLanguage: Record<UiLanguage, TravelerMessages> = {
  en: travelerMessagesEnglish,
  ko: travelerMessagesKorean,
};

/** UI 언어 > 여행자 화면 문구 묶음 */
export function getTravelerMessages(uiLanguage: UiLanguage): TravelerMessages {
  return travelerMessagesByLanguage[uiLanguage];
}
