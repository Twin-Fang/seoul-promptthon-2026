/**
 * Spring API 전송 공통: 요청, 오류 변환, 모의 모드 분기
 */
import {
  toSeoulitApiError,
  toSeoulitApiErrorFromResponse,
} from "./SeoulitApiError";

// 개발 도구 전용 (기본 꺼짐): 1 이면 백엔드 없이 고정 응답
export const isMockApiEnabled = process.env.NEXT_PUBLIC_USE_MOCK_API === "1";

export interface ApiRequestOptions {
  method: "GET" | "POST";
  path: string;
  requestBody?: unknown;
  // 다른 출처로 보낼 때만 (스트림 직접 호출)
  origin?: string;
  signal?: AbortSignal;
  acceptHeader?: string;
}

/** 요청 1건: 헤더 구성 > 호출 > 실패 시 공통 오류 변환 */
export async function sendRequest(options: ApiRequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.acceptHeader !== undefined) {
    headers.Accept = options.acceptHeader;
  }
  if (options.requestBody !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${options.origin ?? ""}${options.path}`, {
      method: options.method,
      headers,
      body:
        options.requestBody === undefined
          ? undefined
          : JSON.stringify(options.requestBody),
      cache: "no-store",
      signal: options.signal,
    });
  } catch (caughtError) {
    throw toSeoulitApiError(caughtError);
  }
  if (!response.ok) {
    throw await toSeoulitApiErrorFromResponse(response);
  }
  return response;
}

export async function requestJson<ResponseBody>(
  options: ApiRequestOptions,
): Promise<ResponseBody> {
  if (isMockApiEnabled) {
    const { resolveMockJson } = await import("./mock/mockSeoulitApi");
    return resolveMockJson<ResponseBody>(options.path, options.requestBody);
  }
  const response = await sendRequest(options);
  return (await response.json()) as ResponseBody;
}

export async function requestBlob(path: string): Promise<Blob> {
  if (isMockApiEnabled) {
    const { resolveMockBlob } = await import("./mock/mockSeoulitApi");
    return resolveMockBlob(path);
  }
  const response = await sendRequest({ method: "GET", path });
  return response.blob();
}
