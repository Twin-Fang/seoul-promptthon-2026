import { toKoreanLanguageName } from "@/core/languageLabels";
import { toLanguageColor } from "@/core/languageColors";
import { joinClassNames } from "@/design/joinClassNames";

/** 언어 태그: 언어 색 연한 바탕 + 한국어 이름 (번역 보강에서 빠진 언어 표시) */
export function LanguageTag({ languageCode }: { languageCode: string }) {
  return (
    <span
      className={joinClassNames(
        "inline-flex items-center rounded-full px-2 py-px text-xs font-semibold whitespace-nowrap",
        toLanguageColor(languageCode).tagClassName,
      )}
    >
      {toKoreanLanguageName(languageCode)}
    </span>
  );
}
