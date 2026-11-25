/**
 * API 오류 공통 형태: 서버의 {code, message} 또는 화면 쪽 통신 오류
 */
export class SeoulitApiError extends Error {
  readonly code: string;
  // 응답을 받지 못했으면 null
  readonly httpStatus: number | null;

  constructor(code: string, message: string, httpStatus: number | null) {
    super(message);
    this.name = "SeoulitApiError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

// 서버 계약 밖 코드 2개: 응답 없음, 본문이 계약 형태가 아님
export const NETWORK_ERROR_CODE = "NETWORK_ERROR";
export const UNEXPECTED_RESPONSE_CODE = "UNEXPECTED_RESPONSE";

/**
 * 실패 응답 > SeoulitApiError (본문 {code, message} 우선)
 */
export async function toSeoulitApiErrorFromResponse(
  response: Response,
): Promise<SeoulitApiError> {
  try {
    const errorBody: unknown = await response.json();
    if (isApiErrorBody(errorBody)) {
      return new SeoulitApiError(
        errorBody.code,
        errorBody.message,
        response.status,
      );
    }
  } catch {
    // 본문이 JSON 이 아님 (백엔드 미기동 시 프록시 오류 등)
  }
  return new SeoulitApiError(
    UNEXPECTED_RESPONSE_CODE,
    `Unexpected response (HTTP ${response.status})`,
    response.status,
  );
}

/**
 * 잡힌 예외 > SeoulitApiError (통신 실패 포함)
 */
export function toSeoulitApiError(caughtError: unknown): SeoulitApiError {
  if (caughtError instanceof SeoulitApiError) {
    return caughtError;
  }
  const message =
    caughtError instanceof Error ? caughtError.message : "Request failed";
  return new SeoulitApiError(NETWORK_ERROR_CODE, message, null);
}

function isApiErrorBody(
  errorBody: unknown,
): errorBody is { code: string; message: string } {
  if (typeof errorBody !== "object" || errorBody === null) {
    return false;
  }
  const candidate = errorBody as Record<string, unknown>;
  return (
    typeof candidate.code === "string" && typeof candidate.message === "string"
  );
}
