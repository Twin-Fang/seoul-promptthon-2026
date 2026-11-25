import type { ButtonHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/** 칩 버튼: 예시 채우기처럼 가벼운 선택지 (연한 면, 작은 반경) */
export function Chip({ children, className, ...buttonAttributes }: ChipProps) {
  return (
    <button
      type="button"
      className={joinClassNames(
        "inline-flex items-center rounded-sm bg-surface/70 px-2.5 py-1 text-base text-text",
        "transition-[background-color,transform] duration-(--seoulit-duration-fast) ease-spring hover:bg-surface active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      {...buttonAttributes}
    >
      {children}
    </button>
  );
}
