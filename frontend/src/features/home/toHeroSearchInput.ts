export type HeroSearchInput =
  | { videoUrl: string | null; captionText: string | null }
  // empty 빈 입력, unsupportedLink YouTube 가 아닌 링크
  | { problem: "empty" | "unsupportedLink" };

// 주소 앞부분을 생략한 YouTube 링크 (youtube.com/..., youtu.be/...)
const SCHEMELESS_YOUTUBE_PATTERN = /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i;
// 공백 없이 http 로 시작 > 설명 글이 아니라 링크 하나
const SINGLE_LINK_PATTERN = /^https?:\/\/\S+$/i;

/** 검색창 한 칸의 글 > 영상 링크 또는 장소 설명 */
export function toHeroSearchInput(
  rawText: string,
  isYouTubeLink: (linkText: string) => boolean,
): HeroSearchInput {
  const text = rawText.trim();
  if (text === "") {
    return { problem: "empty" };
  }
  const linkText = SCHEMELESS_YOUTUBE_PATTERN.test(text) ? `https://${text}` : text;
  if (!SINGLE_LINK_PATTERN.test(linkText)) {
    return { videoUrl: null, captionText: text };
  }
  return isYouTubeLink(linkText)
    ? { videoUrl: linkText, captionText: null }
    : { problem: "unsupportedLink" };
}
