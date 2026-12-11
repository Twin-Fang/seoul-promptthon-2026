import { SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY } from "./storageKeys";

/** 익명 구분용 무작위 값: 처음 보낼 때 만들어 이 브라우저에 보관 (저장소를 못 쓰면 예외 > 전송 안 함) */
export function readClientToken(): string {
  const storedToken = window.localStorage.getItem(SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY);
  if (storedToken !== null) {
    return storedToken;
  }
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  window.localStorage.setItem(SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY, token);
  return token;
}

/** 이미 만든 값만 읽기 (없으면 서버에 하트가 없으므로 null, 새로 만들지 않음) */
export function readExistingClientToken(): string | null {
  try {
    return window.localStorage.getItem(SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}
