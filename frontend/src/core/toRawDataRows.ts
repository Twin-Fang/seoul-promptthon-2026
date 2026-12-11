/** 응답 원본의 값 1개 (label: 필드 경로) */
export interface RawDataRow {
  label: string;
  valueText: string;
}

const isPrimitive = (value: unknown) => ["string", "number", "boolean"].includes(typeof value);

/** 응답 원본 > "경로: 값" 목록 (없는 값·빈 목록은 제외, 지어내지 않음) */
export function toRawDataRows(value: unknown, path = ""): RawDataRow[] {
  if (value === null || value === undefined || value === "") return [];
  if (isPrimitive(value)) return [{ label: path, valueText: String(value) }];
  if (Array.isArray(value)) {
    if (value.every(isPrimitive)) {
      return value.length > 0 ? [{ label: path, valueText: value.join(", ") }] : [];
    }
    return value.flatMap((item, itemIndex) => toRawDataRows(item, `${path}[${itemIndex}]`));
  }
  return Object.entries(value as object).flatMap(([key, child]) => toRawDataRows(child, path ? `${path}.${key}` : key));
}
