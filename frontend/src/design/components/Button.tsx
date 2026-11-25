import type { ButtonHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "small" | "medium";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // 진행 중 표시 (누를 수 없음)
  isLoading?: boolean;
  children: ReactNode;
}

const classNameByVariant: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-accent-strong border border-transparent",
  secondary:
    "bg-surface text-text border border-border-strong hover:bg-surface-muted",
  ghost:
    "bg-transparent text-text-muted border border-transparent hover:bg-surface-muted hover:text-text",
};

const classNameBySize: Record<ButtonSize, string> = {
  small: "h-8 px-3 text-xs gap-1.5",
  medium: "h-11 px-5 text-sm gap-2",
};

/** 버튼: 종류 3개(primary, secondary, ghost), 진행 중 점 표시 */
export function Button({
  variant = "primary",
  size = "medium",
  isLoading = false,
  disabled,
  className,
  children,
  type = "button",
  ...buttonAttributes
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={joinClassNames(
        "inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50",
        classNameByVariant[variant],
        classNameBySize[size],
        className,
      )}
      {...buttonAttributes}
    >
      {isLoading && (
        <span
          aria-hidden
          className="size-2 rounded-full bg-current animate-progress-pulse"
        />
      )}
      {children}
    </button>
  );
}
