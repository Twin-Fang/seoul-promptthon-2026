import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { TimelineMessages } from "./TimelineMessages";
import { timelineMessagesEnglish } from "./timelineMessagesEnglish";
import { timelineMessagesKorean } from "./timelineMessagesKorean";
import { timelineMessagesJapanese } from "./timelineMessagesJapanese";
import { timelineMessagesChineseSimplified } from "./timelineMessagesChineseSimplified";
import { timelineMessagesChineseTraditional } from "./timelineMessagesChineseTraditional";
import { timelineMessagesSpanish } from "./timelineMessagesSpanish";
import { timelineMessagesFrench } from "./timelineMessagesFrench";
import { timelineMessagesGerman } from "./timelineMessagesGerman";
import { timelineMessagesRussian } from "./timelineMessagesRussian";

const timelineMessagesByLanguage: Record<UiLanguage, TimelineMessages> = {
  en: timelineMessagesEnglish,
  ko: timelineMessagesKorean,
  ja: timelineMessagesJapanese,
  "zh-CN": timelineMessagesChineseSimplified,
  "zh-TW": timelineMessagesChineseTraditional,
  es: timelineMessagesSpanish,
  fr: timelineMessagesFrench,
  de: timelineMessagesGerman,
  ru: timelineMessagesRussian,
};

/** UI 언어 > 타임라인 화면 문구 묶음 */
export function getTimelineMessages(uiLanguage: UiLanguage): TimelineMessages {
  return timelineMessagesByLanguage[uiLanguage];
}
