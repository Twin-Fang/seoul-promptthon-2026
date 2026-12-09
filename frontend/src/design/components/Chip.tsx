import type { ButtonHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/** 칩 버튼: 예시 채우기처럼 가벼운 선택지 (점선 테두리, 누르면 실선) */
export function Chip({ children, className, ...buttonAttributes }: ChipProps) {
  return (
    <button
      type="button"
      className={joinClassNames(
        "inline-flex items-center rounded-full border border-dashed border-border-strong px-3 py-1 text-sm text-text",
        "transition-[background-color,border-color,transform] duration-(--seoulit-duration-fast) ease-spring hover:border-solid hover:border-text hover:bg-surface active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      {...buttonAttributes}
    >
      {children}
    </button>
  );
}
