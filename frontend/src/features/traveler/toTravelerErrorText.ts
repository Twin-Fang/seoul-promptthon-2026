import type { SeoulitApiError } from "@/api/SeoulitApiError";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

/** API 오류 > 여행자 화면 문구 (코드별 문구 > 서버 문구 > 기본 문구) */
export function toTravelerErrorText(
  apiError: SeoulitApiError,
  messages: TravelerMessages,
): string {
  return (
    messages.errorTextByCode[apiError.code] ??
    (apiError.message || messages.unknownErrorText)
  );
}
