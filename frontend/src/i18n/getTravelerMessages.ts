import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { TravelerMessages } from "./TravelerMessages";
import { travelerMessagesEnglish } from "./travelerMessagesEnglish";
import { travelerMessagesKorean } from "./travelerMessagesKorean";
import { travelerMessagesJapanese } from "./travelerMessagesJapanese";
import { travelerMessagesChineseSimplified } from "./travelerMessagesChineseSimplified";
import { travelerMessagesChineseTraditional } from "./travelerMessagesChineseTraditional";
import { travelerMessagesSpanish } from "./travelerMessagesSpanish";
import { travelerMessagesFrench } from "./travelerMessagesFrench";
import { travelerMessagesGerman } from "./travelerMessagesGerman";
import { travelerMessagesRussian } from "./travelerMessagesRussian";

const travelerMessagesByLanguage: Record<UiLanguage, TravelerMessages> = {
  en: travelerMessagesEnglish,
  ko: travelerMessagesKorean,
  ja: travelerMessagesJapanese,
  "zh-CN": travelerMessagesChineseSimplified,
  "zh-TW": travelerMessagesChineseTraditional,
  es: travelerMessagesSpanish,
  fr: travelerMessagesFrench,
  de: travelerMessagesGerman,
  ru: travelerMessagesRussian,
};

/** UI 언어 > 여행자 화면 문구 묶음 */
export function getTravelerMessages(uiLanguage: UiLanguage): TravelerMessages {
  return travelerMessagesByLanguage[uiLanguage];
}
