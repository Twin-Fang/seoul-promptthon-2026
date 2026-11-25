import Link from "next/link";
import type { ReactNode } from "react";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import {
  toButtonClassName,
  type ButtonSize,
  type ButtonVariant,
} from "./Button";

interface LinkButtonProps {
  // 안쪽 경로(/dashboard, #faq) 또는 바깥 http(s) 주소
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  // 바깥 주소면 새 탭 (안전하지 않은 주소는 그리지 않음)
  isExternal?: boolean;
  className?: string;
  children: ReactNode;
}

/** 버튼 모양 링크: 안쪽 이동은 Link, 바깥 주소는 새 탭 + noopener */
export function LinkButton({
  href,
  variant = "dark",
  size = "medium",
  isExternal = false,
  className,
  children,
}: LinkButtonProps) {
  const linkClassName = toButtonClassName(variant, size, className);
  if (isExternal) {
    const safeUrl = toSafeExternalUrl(href);
    if (safeUrl === null) {
      return null;
    }
    return (
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={linkClassName}>
      {children}
    </Link>
  );
}
