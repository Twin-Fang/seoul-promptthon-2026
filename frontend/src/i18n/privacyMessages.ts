import { privacyMessagesKorean } from "./privacyMessagesKorean";
import { privacyMessagesEnglish } from "./privacyMessagesEnglish";
import { privacyMessagesJapanese } from "./privacyMessagesJapanese";
import { privacyMessagesChineseSimplified } from "./privacyMessagesChineseSimplified";
import { privacyMessagesChineseTraditional } from "./privacyMessagesChineseTraditional";
import { privacyMessagesSpanish } from "./privacyMessagesSpanish";
import { privacyMessagesFrench } from "./privacyMessagesFrench";
import { privacyMessagesGerman } from "./privacyMessagesGerman";
import { privacyMessagesRussian } from "./privacyMessagesRussian";
import type { UiLanguage } from "@/api/seoulitApiTypes";

/**
 * 개인정보처리방침 문구. 법률 검토를 거치지 않은 초안 (#97)
 * 보존 90일: backend application.yml 의 seoulit.retention.analysis-retention-days 와 함께 바꿔야 함
 */
export interface PrivacyMessages {
  title: string;
  draftNotice: string;
  sections: Array<{ heading: string; lines: string[] }>;
}

const privacyMessagesByLanguage: Record<UiLanguage, PrivacyMessages> = {
  ko: privacyMessagesKorean,
  en: privacyMessagesEnglish,
  ja: privacyMessagesJapanese,
  "zh-CN": privacyMessagesChineseSimplified,
  "zh-TW": privacyMessagesChineseTraditional,
  es: privacyMessagesSpanish,
  fr: privacyMessagesFrench,
  de: privacyMessagesGerman,
  ru: privacyMessagesRussian,
};

export function getPrivacyMessages(uiLanguage: UiLanguage): PrivacyMessages {
  return privacyMessagesByLanguage[uiLanguage];
}
