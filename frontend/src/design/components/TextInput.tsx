import type { InputHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// hero: 56 (첫 화면), outlined: 44 (결과·대시보드) / 둘 다 흰 면 + 1px 선, 초점이면 잉크 선
type TextInputAppearance = "hero" | "outlined";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  // 라벨을 화면에서 숨김 (보조 기술에는 읽힘)
  isLabelHidden?: boolean;
  appearance?: TextInputAppearance;
  // 입력 안 오른쪽 자리 (지우기 버튼 등)
  trailingContent?: ReactNode;
}

const classNameByAppearance: Record<TextInputAppearance, string> = {
  hero: "h-14 bg-surface border border-border px-5",
  outlined: "h-11 bg-surface border border-border px-4",
};

/** 한 줄 입력: 각진 상자(반경 2), 라벨 포함 */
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
          "seoulit-field flex items-center gap-2 rounded-sm",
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
