/** 제출할 캡션: 링크 칸에 쓴 설명 + 캡션 칸 (캡션 칸이 안 보이는 compact 는 이전 값 제외) */
export function toSubmittedCaptionText({
  isHero,
  typedCaptionText,
  fieldCaptionText,
}: {
  isHero: boolean;
  typedCaptionText: string | null | undefined;
  fieldCaptionText: string;
}): string | null {
  const visibleFieldCaptionText = isHero ? fieldCaptionText.trim() : "";
  return [typedCaptionText, visibleFieldCaptionText].filter(Boolean).join("\n") || null;
}
