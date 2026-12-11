import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { ResultMessages } from "./ResultMessages";
import { resultMessagesJapanese } from "./resultMessagesJapanese";
import { resultMessagesChineseSimplified } from "./resultMessagesChineseSimplified";
import { resultMessagesChineseTraditional } from "./resultMessagesChineseTraditional";
import { resultMessagesSpanish } from "./resultMessagesSpanish";
import { resultMessagesFrench } from "./resultMessagesFrench";
import { resultMessagesGerman } from "./resultMessagesGerman";
import { resultMessagesRussian } from "./resultMessagesRussian";

/** 한국어·영어를 뺀 화면 언어 > 결과 화면 문구 묶음 */
export const resultMessagesOtherLanguages: Record<Exclude<UiLanguage, "ko" | "en">, ResultMessages> = {
  ja: resultMessagesJapanese,
  "zh-CN": resultMessagesChineseSimplified,
  "zh-TW": resultMessagesChineseTraditional,
  es: resultMessagesSpanish,
  fr: resultMessagesFrench,
  de: resultMessagesGerman,
  ru: resultMessagesRussian,
};
