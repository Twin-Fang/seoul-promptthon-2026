/** 편의시설 항목 > [{ label: "휠체어", text: "대여 가능" }] (값이 있는 항목만) */
export function toAccessibilityEntries(
  accessibility: Record<string, string | null> | null | undefined,
  labels: Record<string, string>,
) {
  return Object.entries(accessibility ?? {})
    .filter(([, text]) => text)
    .map(([key, text]) => ({ label: labels[key] ?? key, text: text as string }));
}

/** 편의시설 항목 > "휠체어: 대여 가능" 줄 목록 (값이 있는 항목만) */
export function toAccessibilityText(
  accessibility: Record<string, string | null> | null | undefined,
  labels: Record<string, string>,
) {
  return toAccessibilityEntries(accessibility, labels)
    .map(({ label, text }) => `${label}: ${text}`)
    .join("\n");
}
