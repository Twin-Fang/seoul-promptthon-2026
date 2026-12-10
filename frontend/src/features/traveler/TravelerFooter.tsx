"use client";

import { useHasMounted } from "@/core/useHasMounted";
import { LinkButton } from "@/design/components/LinkButton";
import { QrCode } from "@/design/components/QrCode";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface TravelerFooterProps {
  messages: TravelerMessages;
  // 첫 화면에서만 사이트 QR 표시
  hasSiteQrCode?: boolean;
}

/** 바닥글: 데이터 출처, (첫 화면) 이 사이트 주소 QR */
export function TravelerFooter({
  messages,
  hasSiteQrCode = false,
}: TravelerFooterProps) {
  // 주소는 브라우저에서만 알 수 있음
  const hasMounted = useHasMounted();
  return (
    <footer className="mx-auto w-full max-w-dashboard px-4 sm:px-6">
      <div className="perforation-top flex flex-wrap items-end justify-between gap-6 py-10">
        <div className="flex max-w-prose flex-col items-start gap-4">
          <p className="text-sm text-text-muted">{messages.footerText}</p>
          {/* 홈에는 상단 바가 없어 대시보드 이동·화면 모드를 여기에 둠 */}
          {hasSiteQrCode && (
            <div className="flex items-center gap-3">
              <LinkButton href="/dashboard" variant="outline" size="small">
                {messages.dashboardScreenLinkLabel}
              </LinkButton>
              <ThemeToggle label={messages.themeToggleLabel} />
            </div>
          )}
        </div>
        {hasSiteQrCode && hasMounted && (
          <figure className="flex items-center gap-3">
            <QrCode
              content={window.location.origin}
              codeLabel={messages.landing.footerQrLabel}
              className="size-24"
            />
            <figcaption className="max-w-32 text-sm text-text-muted">
              {messages.landing.footerQrCaption}
            </figcaption>
          </figure>
        )}
      </div>
    </footer>
  );
}
