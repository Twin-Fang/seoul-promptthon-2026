// 글자·숫자만 남겨 비교 (기호·띄어쓰기·따옴표 차이 무시)
const toComparableText = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 이미 보여 준 문구에 포함된 문장인지 */
export function isRepeatedText(candidate: string, shownTexts: string[]): boolean {
  const comparable = toComparableText(candidate);
  return comparable !== "" && toComparableText(shownTexts.join("")).includes(comparable);
}
