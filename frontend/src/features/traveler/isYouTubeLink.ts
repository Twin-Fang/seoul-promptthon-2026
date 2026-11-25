// 서버 VideoUrlParser 가 받는 호스트와 같은 목록
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

/** 입력한 글이 YouTube 주소 모양인지 (http·https, YouTube 호스트) */
export function isYouTubeLink(linkText: string): boolean {
  try {
    const parsedUrl = new URL(linkText);
    const isWebProtocol =
      parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
    return isWebProtocol && YOUTUBE_HOSTS.has(parsedUrl.hostname.toLowerCase());
  } catch {
    return false;
  }
}
