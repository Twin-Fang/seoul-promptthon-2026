import type { StepDetailMessages } from "./StepDetailMessages";
import { formatRussianCount } from "./russianPlural";
import { toIntlLocale } from "@/core/uiLanguages";

/** 처리 단계 요약 문구: 러시아어 */
export const stepDetailMessagesRussian: StepDetailMessages = {
  formatVideoTextRead: (characterCount, hasThumbnail) =>
    `Символов текста видео прочитано: ${characterCount.toLocaleString(toIntlLocale("ru"))}${hasThumbnail ? " · с превью" : ""}`,
  formatPlaceNames: (placeCount, placeNames) => {
    const hiddenPlaceCount = placeCount - placeNames.length;
    return `${formatRussianCount(placeCount, "место", "места", "мест")}: ${placeNames.join(", ")}${hiddenPlaceCount > 0 ? ` и ещё ${hiddenPlaceCount}` : ""}`;
  },
  noPlaceFoundText: "Места в Сеуле не найдены",
  ignoredInstructionText: "текст, похожий на команду, проигнорирован",
  formatCandidates: (candidateCount, retrievalModeText) =>
    `${formatRussianCount(candidateCount, "официальный кандидат", "официальных кандидата", "официальных кандидатов")}${retrievalModeText === null ? "" : ` · ${retrievalModeText}`}`,
  retrievalModeTextByMode: {
    HYBRID: "смысловой поиск + по ключевым словам",
    KEYWORD_ONLY: "только поиск по ключевым словам",
  },
  formatMatched: (matchedCount, placeCount) =>
    `совпало ${matchedCount} из ${placeCount}`,
  formatOfficialDetails: (officialDetailCount) =>
    formatRussianCount(officialDetailCount, "официальная запись", "официальные записи", "официальных записей"),
  formatCrowd: (liveCount) =>
    liveCount === 0
      ? "нет данных о загруженности рядом"
      : `загруженность: ${formatRussianCount(liveCount, "замер", "замера", "замеров")} в реальном времени`,
  fallbackTextByKind: {
    SAVED_RESULT: "использован сохранённый результат",
    SECONDARY_MODEL: "ответила резервная модель",
    RULE_BASED_JUDGE: "сопоставление по правилам вместо ИИ",
    KEYWORD_ONLY_RETRIEVAL: "только поиск по ключевым словам",
  },
  timeLimitedText: "сокращено под лимит времени",
};
