/**
 * 짧은 시간에 들어온 키를 모아 한 번에 묻는 조회기: 키별 결과 기억, 일괄 요청이 실패하면 모든 키가 null
 * 같은 키는 1번만 묻고, 한 번에 묻는 수는 batchSize 까지 (넘으면 나눠서 요청)
 */
export function createBatchedLookup<Value>(
  fetchBatch: (keys: string[]) => Promise<Record<string, Value>>,
  waitMilliseconds: number,
  batchSize: number,
): (key: string) => Promise<Value | null> {
  const valueByKey = new Map<string, Promise<Value | null>>();
  let pendingKeys: string[] = [];
  const resolverByKey = new Map<string, (value: Value | null) => void>();

  function flush() {
    const keys = pendingKeys;
    pendingKeys = [];
    for (let start = 0; start < keys.length; start += batchSize) {
      const batchKeys = keys.slice(start, start + batchSize);
      fetchBatch(batchKeys).then(
        (valueByBatchKey) => batchKeys.forEach((key) => resolverByKey.get(key)?.(valueByBatchKey[key] ?? null)),
        () => batchKeys.forEach((key) => resolverByKey.get(key)?.(null)),
      );
    }
  }

  return (key) => {
    let value = valueByKey.get(key);
    if (value === undefined) {
      value = new Promise<Value | null>((resolve) => {
        resolverByKey.set(key, resolve);
      });
      valueByKey.set(key, value);
      if (pendingKeys.length === 0) {
        setTimeout(flush, waitMilliseconds);
      }
      pendingKeys.push(key);
    }
    return value;
  };
}
