import type { ButtonHTMLAttributes, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export type ButtonVariant = "primary" | "dark" | "outline" | "ghost";
export type ButtonSize = "small" | "medium" | "large";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // 진행 중 표시 (누를 수 없음)
  isLoading?: boolean;
  children: ReactNode;
}

// primary 라벤더 + 잉크 글자, dark 잉크 + 흰 글자, outline 잉크 실선, ghost 글자만
const classNameByVariant: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover border border-transparent",
  dark: "bg-inverse text-on-inverse hover:bg-inverse-hover border border-transparent",
  outline: "bg-transparent text-text border border-text hover:bg-surface-muted",
  ghost:
    "bg-transparent text-text border border-transparent hover:bg-surface-muted",
};

// 높이: small 32, medium 44, large 56
const classNameBySize: Record<ButtonSize, string> = {
  small: "h-8 px-3.5 text-sm gap-1.5",
  medium: "h-11 px-6 text-base gap-2",
  large: "h-14 px-8 text-base gap-2",
};

/** 알약 버튼 공통 클래스 (링크 모양 버튼도 같은 값 사용) */
export function toButtonClassName(
  variant: ButtonVariant,
  size: ButtonSize,
  className?: string,
): string {
  return joinClassNames(
    "inline-flex shrink-0 items-center justify-center rounded-full font-semibold whitespace-nowrap",
    "transition-[background-color,transform,opacity] duration-(--seoulit-duration-fast) ease-spring active:scale-[0.98]",
    "disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
    classNameByVariant[variant],
    classNameBySize[size],
    className,
  );
}

/** 알약 버튼: 종류 4개, 크기 3개, 누르면 살짝 줄어듦, 진행 중 점 표시 */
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
      className={toButtonClassName(variant, size, className)}
      {...buttonAttributes}
    >
      {isLoading && (
        <span
          aria-hidden
          className="size-2 animate-pulse-dot rounded-full bg-current"
        />
      )}
      {children}
    </button>
  );
}
