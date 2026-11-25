import type { TextareaHTMLAttributes } from "react";
import { joinClassNames } from "../joinClassNames";

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

/** 여러 줄 입력: 라벨 포함 */
export function TextArea({
  label,
  className,
  id,
  ...textAreaAttributes
}: TextAreaProps) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-sm font-semibold text-text">
        {label}
      </span>
      <textarea
        id={id}
        className={joinClassNames(
          "w-full resize-y rounded-md border border-border-strong bg-surface px-4 py-3 text-sm text-text placeholder:text-text-subtle",
          "disabled:opacity-60",
          className,
        )}
        {...textAreaAttributes}
      />
    </label>
  );
}
