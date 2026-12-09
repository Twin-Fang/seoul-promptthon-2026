import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { TimelineMessages } from "./TimelineMessages";
import { timelineMessagesEnglish } from "./timelineMessagesEnglish";
import { timelineMessagesKorean } from "./timelineMessagesKorean";

const timelineMessagesByLanguage: Record<UiLanguage, TimelineMessages> = {
  en: timelineMessagesEnglish,
  ko: timelineMessagesKorean,
};

/** UI 언어 > 타임라인 화면 문구 묶음 */
export function getTimelineMessages(uiLanguage: UiLanguage): TimelineMessages {
  return timelineMessagesByLanguage[uiLanguage];
}
