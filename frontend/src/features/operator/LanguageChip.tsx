import { toKoreanLanguageName } from "@/core/languageLabels";
import { toLanguageColor } from "@/core/languageColors";
import { joinClassNames } from "@/design/joinClassNames";

interface LanguageChipProps {
  languageCode: string;
  // 코드 옆에 붙는 영상 수 (없으면 코드만)
  videoCount?: number;
}

/** 언어 칩: 언어 색 작은 점 + 코드(ZH-CN 은 ZH) + 선택 영상 수, 이름은 마우스를 올리면 */
export function LanguageChip({ languageCode, videoCount }: LanguageChipProps) {
  return (
    <span
      title={toKoreanLanguageName(languageCode)}
      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-1.5 py-px text-xs font-semibold whitespace-nowrap"
    >
      <span
        aria-hidden
        className={joinClassNames("size-1.5 rounded-full", toLanguageColor(languageCode).backgroundClassName)}
      />
      {languageCode.split("-")[0].toUpperCase()}
      {videoCount !== undefined && <b className="tabular-nums">{videoCount}</b>}
    </span>
  );
}
