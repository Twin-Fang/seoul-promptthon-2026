import type { InputHTMLAttributes } from "react";
import { joinClassNames } from "../joinClassNames";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  // 라벨을 화면에서 숨김 (보조 기술에는 읽힘)
  isLabelHidden?: boolean;
}

/** 한 줄 입력: 라벨 포함 */
export function TextInput({
  label,
  isLabelHidden = false,
  className,
  id,
  ...inputAttributes
}: TextInputProps) {
  return (
    <label htmlFor={id} className="block">
      <span
        className={joinClassNames(
          "mb-1.5 block text-sm font-semibold text-text",
          isLabelHidden && "sr-only",
        )}
      >
        {label}
      </span>
      <input
        id={id}
        className={joinClassNames(
          "h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-base text-text placeholder:text-text-subtle",
          "disabled:opacity-60",
          className,
        )}
        {...inputAttributes}
      />
    </label>
  );
}
