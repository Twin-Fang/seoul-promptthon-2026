/**
 * 외부에서 온 URL > 링크로 써도 되는 http(s) 주소만 통과, 아니면 null
 */
export function toSafeExternalUrl(externalUrl: string | null): string | null {
  if (externalUrl === null) {
    return null;
  }
  try {
    const parsedUrl = new URL(externalUrl);
    const isWebProtocol =
      parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
    return isWebProtocol ? parsedUrl.toString() : null;
  } catch {
    return null;
  }
}
