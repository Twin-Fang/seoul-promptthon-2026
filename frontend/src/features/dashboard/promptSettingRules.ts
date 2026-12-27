/**
 * AI 판정 프롬프트 구역 규칙: 설명 나누기, 편집 상태, 시각 표시, 이력 값 표시
 * (화면 밖 테스트에서도 불러오므로 다른 모듈을 가져오지 않음)
 */

// 데이터 서버 계약: 값은 10,000자까지, 비우면 기본값으로 복귀
export const PROMPT_VALUE_MAXIMUM_LENGTH = 10_000;
export const DEFAULT_VALUE_LABEL = "기본값";

/** 설명 "제목. 코드가 붙이는 것" > 제목과 덧붙임 (마침표가 없으면 전체가 제목) */
export function splitPromptDescription(description: string): {
  title: string;
  note: string | null;
} {
  const trimmed = description.trim();
  const separatorIndex = trimmed.indexOf(". ");
  if (separatorIndex < 0) {
    return { title: trimmed, note: null };
  }
  const note = trimmed.slice(separatorIndex + 2).trim();
  return {
    title: trimmed.slice(0, separatorIndex).trim(),
    note: note === "" ? null : note,
  };
}

export interface PromptDraftStatus {
  characterCount: number;
  isOverLimit: boolean;
  // 저장할 바뀐 내용이 있는지 (공백만이면 기본값 복귀로 봄)
  hasChanged: boolean;
  // 저장하면 기본값으로 돌아가는지
  willResetToDefault: boolean;
}

/** 편집 중인 값 > 글자 수, 한도 초과, 저장할 변화, 기본값 복귀 여부 */
export function toPromptDraftStatus(
  setting: { value: string; isOverridden: boolean },
  draftValue: string,
): PromptDraftStatus {
  const willResetToDefault = draftValue.trim() === "";
  const hasChanged = willResetToDefault
    ? setting.isOverridden
    : draftValue !== setting.value;
  return {
    characterCount: draftValue.length,
    isOverLimit: draftValue.length > PROMPT_VALUE_MAXIMUM_LENGTH,
    hasChanged,
    willResetToDefault,
  };
}

/** UTC 시각 > 서울 시간 "yyyy-MM-dd HH:mm" (없거나 읽을 수 없으면 "-") */
export function formatPromptTimestamp(utcText: string | null): string {
  if (utcText === null) {
    return "-";
  }
  const date = new Date(utcText);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

/** 이력 값: null 이면 기본값 상태 */
export function toHistoryValueText(value: string | null): string {
  return value ?? DEFAULT_VALUE_LABEL;
}
