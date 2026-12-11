import type { ReactNode } from "react";
import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";

// 카드 바탕 (시안 340x205, 모서리 20, 여백 24)
export const NOW_CARD_CLASS_NAME = "flex min-h-51.25 flex-col items-start rounded-field bg-surface-muted p-6";

interface NowCardLabelProps {
  iconName: IconName;
  // 머리 알약 아이콘 크기 (시안 SF Symbol 폭: 혼잡도 25, 날씨 22, 대기질 20, 행사 25 / 높이 19)
  iconSizeClassName: string;
  label: string;
}

/** 카드 머리: 흰 알약 라벨 */
export function NowCardLabel({ iconName, iconSizeClassName, label }: NowCardLabelProps) {
  return (
    <p className="flex items-center gap-2 rounded-full bg-surface px-5.75 py-3.5 text-base leading-none font-semibold tracking-compact text-text">
      <Icon name={iconName} className={`${iconSizeClassName} text-tag-teal`} />
      {label}
    </p>
  );
}

interface NowCardProps extends NowCardLabelProps {
  // 안내 문장 아래 작은 표시 (AI가 정리한 안내)
  trailingText?: string | null;
  // 큰 값과 의미색
  valueText: string;
  valueClassName?: string;
  // AI 안내 문장 (있으면 크게, 원본 값은 작은 보조 줄로)
  guideText?: string | null;
  description: string | null | undefined | false;
  sourceText: string | null;
  children?: ReactNode;
}

/** 작은 카드: 알약 라벨 > 큰 값 > (AI 안내) > 설명 > 출처 */
export function NowCard({
  iconName,
  iconSizeClassName,
  label,
  trailingText,
  valueText,
  valueClassName = "text-text",
  guideText,
  description,
  sourceText,
}: NowCardProps) {
  const hasGuide = Boolean(guideText);
  return (
    <div className={NOW_CARD_CLASS_NAME}>
      <NowCardLabel iconName={iconName} iconSizeClassName={iconSizeClassName} label={label} />
      <p className={joinClassNames("mt-4 text-feature leading-8 font-bold tracking-heading break-keep tabular-nums", valueClassName)}>
        {valueText}
      </p>
      {hasGuide && (
        <>
          <p className="mt-2.5 text-lg leading-6.5 font-medium tracking-compact break-keep text-text">{guideText}</p>
          {trailingText && (
            <p className="mt-2 flex items-center gap-1 text-sm leading-none tracking-compact text-text-subtitle">
              <Icon name="sparkles" className="h-3.5 w-3.5" />
              {trailingText}
            </p>
          )}
        </>
      )}
      {/* 원본 측정값: 안내가 있으면 작은 보조 줄(여러 줄은 · 로 이음), 없으면 시안대로 첫 줄만 */}
      {description && (
        <p
          title={description}
          className={joinClassNames(
            hasGuide
              ? "mt-2.5 line-clamp-2 text-sm leading-5 tracking-compact break-keep text-text-subtitle"
              : "mt-2.5 -mb-0.5 line-clamp-1 text-lg leading-5.5 font-medium tracking-compact break-all text-text",
          )}
        >
          {hasGuide ? description.split("\n").join(" · ") : description.split("\n")[0]}
        </p>
      )}
      {sourceText && <p className="mt-auto -mb-0.5 pt-3.5 text-base leading-5 tracking-compact text-text-subtitle">{sourceText}</p>}
    </div>
  );
}
