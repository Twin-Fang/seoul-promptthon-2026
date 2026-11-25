// 해시태그 낱말 (#seoul, #서울여행)
const HASHTAG_PATTERN = /#[^\s#]+/g;
// 화면 제목 길이 한도 (글자 수, 넘으면 말줄임)
const MAXIMUM_TITLE_LENGTH = 70;
const ELLIPSIS = "…";

/** 영상 제목 정리: 해시태그 제거 > 공백 정리 > 70자 넘으면 말줄임 (남는 글자가 없으면 null) */
export function toCleanVideoTitle(rawTitle: string | null): string | null {
  if (rawTitle === null) {
    return null;
  }
  const titleWithoutHashtags = rawTitle
    .replace(HASHTAG_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (titleWithoutHashtags === "") {
    return null;
  }
  const titleCharacters = Array.from(titleWithoutHashtags);
  return titleCharacters.length <= MAXIMUM_TITLE_LENGTH
    ? titleWithoutHashtags
    : `${titleCharacters.slice(0, MAXIMUM_TITLE_LENGTH).join("").trimEnd()}${ELLIPSIS}`;
}
