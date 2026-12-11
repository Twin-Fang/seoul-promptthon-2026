/**
 * 영상 언어 코드 > 색 단일 지점: 표의 언어 칩, 상세의 언어 막대, 한눈에 보기 주간 차트가 같은 색을 씀
 * 순수 함수 파일 (Tailwind 가 클래스 이름을 찾을 수 있게 전체 이름으로 적음)
 */

// 색을 가진 언어 (그 밖의 언어는 회색)
const languageColorByCode = {
  en: { backgroundClassName: "bg-tag-purple", textClassName: "text-tag-purple" },
  ja: { backgroundClassName: "bg-accent", textClassName: "text-accent-text" },
  zh: { backgroundClassName: "bg-verified", textClassName: "text-verified" },
  ko: { backgroundClassName: "bg-tag-teal", textClassName: "text-tag-teal" },
  ms: { backgroundClassName: "bg-caution", textClassName: "text-caution" },
} as const;

const OTHER_LANGUAGE_COLOR = {
  backgroundClassName: "bg-border-strong",
  textClassName: "text-text-muted",
} as const;

export interface LanguageColor {
  // 점·막대 바탕 클래스
  backgroundClassName: string;
  // 글자 클래스
  textClassName: string;
}

/** 언어 코드(zh-CN 은 zh 와 같은 색) > 색 */
export function toLanguageColor(languageCode: string): LanguageColor {
  const baseCode = languageCode.split("-")[0].toLowerCase() as keyof typeof languageColorByCode;
  return languageColorByCode[baseCode] ?? OTHER_LANGUAGE_COLOR;
}
