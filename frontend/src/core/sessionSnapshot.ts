/**
 * 세션 스냅샷: 마지막으로 성공한 응답을 sessionStorage 에 보관 (새로고침 뒤 바로 복원용)
 */

// Storage 중 쓰는 부분만 (테스트에서 가짜로 대체)
export interface SnapshotStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface SessionSnapshot<Value> {
  // 저장 시각 (ISO)
  savedAt: string;
  value: Value;
}

/** 스냅샷 읽기: 없음·깨짐·저장소 접근 불가면 null */
export function readSessionSnapshot<Value>(
  storage: SnapshotStorage | null,
  storageKey: string,
): SessionSnapshot<Value> | null {
  if (storage === null) {
    return null;
  }
  try {
    const storedText = storage.getItem(storageKey);
    if (storedText === null) {
      return null;
    }
    const parsedSnapshot: unknown = JSON.parse(storedText);
    const isSnapshot =
      typeof parsedSnapshot === "object" &&
      parsedSnapshot !== null &&
      typeof (parsedSnapshot as { savedAt?: unknown }).savedAt === "string" &&
      "value" in parsedSnapshot;
    return isSnapshot ? (parsedSnapshot as SessionSnapshot<Value>) : null;
  } catch {
    return null;
  }
}

/** 스냅샷 쓰기: 용량 초과·접근 불가는 조용히 건너뜀 (성공 여부 반환) */
export function writeSessionSnapshot<Value>(
  storage: SnapshotStorage | null,
  storageKey: string,
  value: Value,
  savedAt: string,
): boolean {
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(storageKey, JSON.stringify({ savedAt, value }));
    return true;
  } catch {
    return false;
  }
}

/** 스냅샷 지우기: 접근 불가는 조용히 건너뜀 */
export function removeSessionSnapshot(
  storage: SnapshotStorage | null,
  storageKey: string,
): void {
  try {
    storage?.removeItem?.(storageKey);
  } catch {
    // 지우지 못해도 화면 동작에는 영향 없음
  }
}

/** 브라우저 sessionStorage (서버·차단 환경이면 null) */
export function getBrowserSessionStorage(): SnapshotStorage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
