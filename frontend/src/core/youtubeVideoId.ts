/**
 * 유튜브 주소 > 영상 id 안전 추출 (순수 함수 파일)
 */

// 서버 VideoUrlParser 가 받는 호스트와 같은 목록
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);
const SHORT_LINK_HOST = "youtu.be";
// 영상 id: 영문·숫자·-·_ 11자
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
// 경로 맨 앞이 이 말이면 다음 조각이 영상 id (/shorts/ID)
const VIDEO_PATH_PREFIXES = new Set(["shorts", "embed", "live", "v"]);

/** 유튜브 주소 > 영상 id (http·https, 유튜브 호스트, 11자 id 모양일 때만, 아니면 null) */
export function toYouTubeVideoId(videoUrl: string | null): string | null {
  if (videoUrl === null) {
    return null;
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(videoUrl);
  } catch {
    return null;
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return null;
  }
  const hostName = parsedUrl.hostname.toLowerCase();
  const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
  let candidateId: string | undefined;
  if (hostName === SHORT_LINK_HOST) {
    candidateId = pathSegments[0];
  } else if (YOUTUBE_HOSTS.has(hostName)) {
    candidateId =
      pathSegments[0] === "watch"
        ? (parsedUrl.searchParams.get("v") ?? undefined)
        : VIDEO_PATH_PREFIXES.has(pathSegments[0] ?? "")
          ? pathSegments[1]
          : undefined;
  }
  return candidateId !== undefined && VIDEO_ID_PATTERN.test(candidateId) ? candidateId : null;
}

/** 영상 ID > 유튜브 기본 썸네일 */
export const toYouTubeThumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

/** 영상 ID + 시작 초 > 그 시각부터 재생하는 유튜브 주소 */
export const toYouTubeWatchUrlAt = (videoId: string, startSeconds: number) =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&t=${Math.max(0, Math.floor(startSeconds))}s`;
