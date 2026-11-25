/** 글자 복사: 성공 여부 반환 (권한 없음·미지원이면 false) */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
