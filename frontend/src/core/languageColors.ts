/**
 * 영상 언어 코드 > 색 단일 지점: 표의 언어 칩, 상세의 언어 막대, 주간 차트, 원그래프가 같은 색을 씀
 * 색 값 원본은 design/tokens.css 의 language 토큰 (Tailwind 가 클래스 이름을 찾도록 전체 이름으로 적음)
 */

// 색을 가진 언어 10개 (그 밖의 언어는 회색)
const languageColorByCode = {
  "ko": { backgroundClassName: "bg-language-ko-dot", strokeClassName: "stroke-language-ko-dot", textClassName: "text-language-ko-text", tagClassName: "bg-language-ko-dot/18 text-language-ko-text" },
  "en": { backgroundClassName: "bg-language-en-dot", strokeClassName: "stroke-language-en-dot", textClassName: "text-language-en-text", tagClassName: "bg-language-en-dot/18 text-language-en-text" },
  "ja": { backgroundClassName: "bg-language-ja-dot", strokeClassName: "stroke-language-ja-dot", textClassName: "text-language-ja-text", tagClassName: "bg-language-ja-dot/18 text-language-ja-text" },
  "zh-cn": { backgroundClassName: "bg-language-zh-cn-dot", strokeClassName: "stroke-language-zh-cn-dot", textClassName: "text-language-zh-cn-text", tagClassName: "bg-language-zh-cn-dot/18 text-language-zh-cn-text" },
  "zh-tw": { backgroundClassName: "bg-language-zh-tw-dot", strokeClassName: "stroke-language-zh-tw-dot", textClassName: "text-language-zh-tw-text", tagClassName: "bg-language-zh-tw-dot/18 text-language-zh-tw-text" },
  "es": { backgroundClassName: "bg-language-es-dot", strokeClassName: "stroke-language-es-dot", textClassName: "text-language-es-text", tagClassName: "bg-language-es-dot/18 text-language-es-text" },
  "fr": { backgroundClassName: "bg-language-fr-dot", strokeClassName: "stroke-language-fr-dot", textClassName: "text-language-fr-text", tagClassName: "bg-language-fr-dot/18 text-language-fr-text" },
  "de": { backgroundClassName: "bg-language-de-dot", strokeClassName: "stroke-language-de-dot", textClassName: "text-language-de-text", tagClassName: "bg-language-de-dot/18 text-language-de-text" },
  "ru": { backgroundClassName: "bg-language-ru-dot", strokeClassName: "stroke-language-ru-dot", textClassName: "text-language-ru-text", tagClassName: "bg-language-ru-dot/18 text-language-ru-text" },
  "ms": { backgroundClassName: "bg-language-ms-dot", strokeClassName: "stroke-language-ms-dot", textClassName: "text-language-ms-text", tagClassName: "bg-language-ms-dot/18 text-language-ms-text" },
} as const;

const OTHER_LANGUAGE_COLOR = {
  backgroundClassName: "bg-border-strong",
  strokeClassName: "stroke-border-strong",
  textClassName: "text-text-muted",
  tagClassName: "bg-border-strong/18 text-text-muted",
} as const;

export interface LanguageColor {
  // 점·막대 바탕 클래스
  backgroundClassName: string;
  // 원그래프 조각(SVG 선) 클래스
  strokeClassName: string;
  // 글자 클래스
  textClassName: string;
  // 연한 태그: 점 색 18% 바탕 + 글자 색
  tagClassName: string;
}

// 지역 표기 없는 중국어는 간체와 같은 색
const LANGUAGE_CODE_ALIAS: Record<string, keyof typeof languageColorByCode> = { zh: "zh-cn" };

/** 언어 코드(대소문자 무관, zh 는 zh-CN 과 같은 색) > 색 */
export function toLanguageColor(languageCode: string): LanguageColor {
  const normalizedCode = languageCode.toLowerCase();
  const colorCode = LANGUAGE_CODE_ALIAS[normalizedCode] ?? normalizedCode;
  return languageColorByCode[colorCode as keyof typeof languageColorByCode] ?? OTHER_LANGUAGE_COLOR;
}
