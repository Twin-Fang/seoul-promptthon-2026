// 스킴 없이 "www.example.com/path" 모양으로 온 홈페이지 (호스트 + 점 + 최상위 도메인, 포트·경로 선택)
const SCHEMELESS_WEB_ADDRESS_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}(?::\d{1,5})?(?:[/?#]\S*)?$/;

/**
 * 외부에서 온 URL > 링크로 써도 되는 http(s) 주소만 통과, 아니면 null
 * 스킴이 없는 웹 주소("www.example.com")는 https:// 를 붙임 (javascript: 같은 다른 형식은 계속 막음)
 */
export function toSafeExternalUrl(externalUrl: string | null): string | null {
  if (externalUrl === null) {
    return null;
  }
  const trimmedUrl = externalUrl.trim();
  const candidateUrl = SCHEMELESS_WEB_ADDRESS_PATTERN.test(trimmedUrl) ? `https://${trimmedUrl}` : trimmedUrl;
  try {
    const parsedUrl = new URL(candidateUrl);
    const isWebProtocol =
      parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
    return isWebProtocol ? parsedUrl.toString() : null;
  } catch {
    return null;
  }
}
