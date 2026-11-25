import type { ReactNode } from "react";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";

interface ExternalLinkProps {
  externalUrl: string | null;
  children: ReactNode;
}

/** 외부 링크: http(s) 주소만 링크(잉크 글자 + 밑줄), 아니면 글자만 */
export function ExternalLink({ externalUrl, children }: ExternalLinkProps) {
  const safeUrl = toSafeExternalUrl(externalUrl);
  if (safeUrl === null) {
    return <span>{children}</span>;
  }
  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="text-text underline decoration-border-strong underline-offset-4 transition-colors duration-(--seoulit-duration-fast) hover:text-accent-text hover:decoration-accent-text"
    >
      {children}
    </a>
  );
}
