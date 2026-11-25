import type { InputHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// hero: 56 흰 알약 + 실선 그림자, outlined: 44 잉크 실선 (결과·대시보드)
type TextInputAppearance = "hero" | "outlined";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  // 라벨을 화면에서 숨김 (보조 기술에는 읽힘)
  isLabelHidden?: boolean;
  appearance?: TextInputAppearance;
  // 알약 안 오른쪽 자리 (지우기 버튼 등)
  trailingContent?: ReactNode;
}

const classNameByAppearance: Record<TextInputAppearance, string> = {
  hero: "h-14 bg-surface shadow-hairline px-6",
  outlined: "h-11 bg-surface border border-text px-5",
};

/** 한 줄 입력: 알약 모양, 라벨 포함 */
export function TextInput({
  label,
  isLabelHidden = false,
  appearance = "outlined",
  trailingContent,
  className,
  id,
  ...inputAttributes
}: TextInputProps) {
  return (
    <label htmlFor={id} className="block">
      <span
        className={joinClassNames(
          "mb-2 block text-sm font-semibold text-text",
          isLabelHidden && "sr-only",
        )}
      >
        {label}
      </span>
      <span
        className={joinClassNames(
          "seoulit-field flex items-center gap-2 rounded-full",
          classNameByAppearance[appearance],
          className,
        )}
      >
        <input
          id={id}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted disabled:opacity-60"
          {...inputAttributes}
        />
        {trailingContent}
      </span>
    </label>
  );
}
