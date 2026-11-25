/**
 * 공유·딥링크 쿼리(url, text, title) > 입력 칸 값 (Android 공유 시트는 주소를 text 에 담아 보내기도 함)
 */

export interface SharedInput {
  videoUrl: string | null;
  captionText: string | null;
}

const FIRST_WEB_URL_PATTERN = /https?:\/\/\S+/;

function toTrimmedOrNull(text: string | null): string | null {
  const trimmedText = (text ?? "").trim();
  return trimmedText === "" ? null : trimmedText;
}

/**
 * 쿼리 3개 > 링크 칸·캡션 칸
 * 링크: url 이 영상 주소면 그것, 아니면 text 속 첫 영상 주소
 * 캡션: text 에서 그 영상 주소를 뺀 나머지 (영상 주소도 text 도 없으면 title), 모두 비면 null
 */
export function toSharedInput(
  query: { url: string | null; text: string | null; title: string | null },
  isVideoLink: (linkText: string) => boolean,
): SharedInput | null {
  const sharedUrl = toTrimmedOrNull(query.url);
  const sharedText = toTrimmedOrNull(query.text);
  const sharedTitle = toTrimmedOrNull(query.title);

  const urlInText = sharedText?.match(FIRST_WEB_URL_PATTERN)?.[0] ?? null;
  const videoUrl =
    sharedUrl !== null && isVideoLink(sharedUrl)
      ? sharedUrl
      : urlInText !== null && isVideoLink(urlInText)
        ? urlInText
        : null;

  // 링크 칸으로 옮긴 영상 주소만 text 에서 뺌 (그 밖의 주소는 캡션 내용이라 그대로 둠)
  const textWithoutUrl = toTrimmedOrNull(
    urlInText !== null && urlInText === videoUrl
      ? (sharedText ?? "").replace(urlInText, " ")
      : sharedText,
  );
  const captionText = textWithoutUrl ?? (videoUrl === null ? sharedTitle : null);

  return videoUrl === null && captionText === null
    ? null
    : { videoUrl, captionText };
}
