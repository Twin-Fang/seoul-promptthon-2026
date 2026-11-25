import type { TextareaHTMLAttributes } from "react";
import { joinClassNames } from "../joinClassNames";

type TextAreaAppearance = "hero" | "outlined";

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  isLabelHidden?: boolean;
  appearance?: TextAreaAppearance;
}

const classNameByAppearance: Record<TextAreaAppearance, string> = {
  hero: "bg-surface shadow-hairline",
  outlined: "bg-surface border border-text",
};

/** 여러 줄 입력: 알약 입력과 같은 계열 (둥근 반경 28), 라벨 포함 */
export function TextArea({
  label,
  isLabelHidden = false,
  appearance = "outlined",
  className,
  id,
  ...textAreaAttributes
}: TextAreaProps) {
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
          "seoulit-field block rounded-xl px-6 py-4",
          classNameByAppearance[appearance],
          className,
        )}
      >
        <textarea
          id={id}
          className="block w-full resize-none bg-transparent text-base text-text placeholder:text-text-muted disabled:opacity-60"
          {...textAreaAttributes}
        />
      </span>
    </label>
  );
}
