/** 편의시설 항목 > "휠체어: 대여 가능" 줄 목록 (값이 있는 항목만) */
export function toAccessibilityText(
  accessibility: Record<string, string | null> | null | undefined,
  labels: Record<string, string>,
) {
  return Object.entries(accessibility ?? {})
    .filter(([, text]) => text)
    .map(([key, text]) => `${labels[key] ?? key}: ${text}`)
    .join("\n");
}
