/**
 * 동향 그래프 표시 문구: 언어 코드 > 이름
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

// 도넛에 쓰는 언어 이름 (코드가 모르는 값이면 코드 그대로)
const languageLabelByCode: Record<string, string> = {
  en: "영어",
  ja: "일본어",
  zh: "중국어",
  ko: "한국어",
  ru: "러시아어",
  ms: "말레이어",
  unknown: "알 수 없음",
  other: "기타",
};

export function toLanguageShareLabel(languageCode: string): string {
  return languageLabelByCode[languageCode] ?? languageCode;
}
