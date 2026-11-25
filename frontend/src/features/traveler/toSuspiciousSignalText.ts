import type { TravelerMessages } from "@/i18n/TravelerMessages";

/** 의심 신호(MODEL, PATTERN) > 경고 줄 뒤에 붙는 짧은 문구 (신호 기록이 없는 예전 결과는 빈 문자열) */
export function toSuspiciousSignalText(
  signals: string[] | undefined,
  messages: TravelerMessages,
): string {
  const isFlaggedByModel = signals?.includes("MODEL") === true;
  const isFlaggedByPattern = signals?.includes("PATTERN") === true;
  if (isFlaggedByModel && isFlaggedByPattern) {
    return ` ${messages.suspiciousInstructionSignalBoth}`;
  }
  if (isFlaggedByModel) {
    return ` ${messages.suspiciousInstructionSignalModel}`;
  }
  return isFlaggedByPattern ? ` ${messages.suspiciousInstructionSignalPattern}` : "";
}
