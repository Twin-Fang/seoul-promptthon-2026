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
  es: "스페인어",
  fr: "프랑스어",
  de: "독일어",
  pt: "포르투갈어",
  hi: "힌디어",
  id: "인도네시아어",
  th: "태국어",
  vi: "베트남어",
  ar: "아랍어",
  tl: "타갈로그어",
  "zh-CN": "중국어 간체",
  "zh-TW": "중국어 번체",
  unknown: "알 수 없음",
  other: "기타",
};

export function toLanguageShareLabel(languageCode: string): string {
  return languageLabelByCode[languageCode] ?? languageCode;
}
