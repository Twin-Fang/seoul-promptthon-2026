"use client";

import Link from "next/link";
import { APP_NAME, APP_VERSION } from "@/core/appInfo";
import { HOME_PATH, MCP_GUIDE_PATH, PRIVACY_POLICY_PATH } from "@/core/routes";
import { useHasMounted } from "@/core/useHasMounted";
import { ExternalLink } from "@/design/components/ExternalLink";
import { QrCode } from "@/design/components/QrCode";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { getMcpMessages } from "@/i18n/mcpMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

// 데이터를 제공하는 기관의 공식 주소
const DATA_SOURCE_LINKS = [
  { messageKey: "footerSourceVisitSeoul", url: "https://korean.visitseoul.net" },
  { messageKey: "footerSourceKoreaTourism", url: "https://knto.or.kr" },
  { messageKey: "footerSourceSeoulOpenData", url: "https://data.seoul.go.kr" },
] as const;

const SERVICE_LINK_CLASS_NAME =
  "text-text-muted transition-colors duration-(--seoulit-duration-fast) hover:text-accent-text";

interface TravelerFooterProps {
  messages: TravelerMessages;
  // 첫 화면에서만 사이트 QR 표시
  hasSiteQrCode?: boolean;
}

/** 바닥글: 브랜드, 바로가기, 데이터 출처, 저작권과 앱 버전 */
export function TravelerFooter({
  messages,
  hasSiteQrCode = false,
}: TravelerFooterProps) {
  // 주소·연도는 브라우저에서만 계산 (정적 생성 결과에 굳지 않도록)
  const hasMounted = useHasMounted();
  return (
    <footer className="mt-16 border-t border-border bg-surface-muted">
      <div className="mx-auto w-full max-w-dashboard px-4 sm:px-6">
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
          <div className="flex max-w-sm flex-col items-start gap-4">
            <SeoulitLogo className="h-6" />
            <p className="text-sm text-text-muted">{messages.footerTagline}</p>
            {/* 홈에는 상단 바가 없어 화면 모드 전환을 여기에 둠 */}
            {hasSiteQrCode && <ThemeToggle label={messages.themeToggleLabel} />}
          </div>

          <nav aria-label={messages.footerServiceHeading} className="flex flex-col items-start gap-3 text-sm">
            <h2 className="font-semibold text-text">{messages.footerServiceHeading}</h2>
            <Link href={HOME_PATH} className={SERVICE_LINK_CLASS_NAME}>
              {messages.footerHomeLabel}
            </Link>
            <Link href={PRIVACY_POLICY_PATH} className={SERVICE_LINK_CLASS_NAME}>
              {messages.footerPrivacyLabel}
            </Link>
            <Link href={MCP_GUIDE_PATH} className={SERVICE_LINK_CLASS_NAME}>
              {getMcpMessages(messages.uiLanguage).footerLinkLabel}
            </Link>
          </nav>

          <div className="flex flex-col items-start gap-3 text-sm">
            <h2 className="font-semibold text-text">{messages.footerSourcesHeading}</h2>
            {DATA_SOURCE_LINKS.map((source) => (
              <ExternalLink key={source.messageKey} externalUrl={source.url}>
                {messages[source.messageKey]}
              </ExternalLink>
            ))}
          </div>

          {hasSiteQrCode && hasMounted && (
            <figure className="hidden flex-col items-start gap-2 sm:flex">
              <QrCode
                content={window.location.origin}
                codeLabel={messages.landing.footerQrLabel}
                className="size-24"
              />
              <figcaption className="max-w-32 text-xs text-text-muted">
                {messages.landing.footerQrCaption}
              </figcaption>
            </figure>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-border py-6 text-xs text-text-muted md:flex-row md:items-end md:justify-between">
          <p className="max-w-prose">{messages.footerText}</p>
          <p className="shrink-0 tabular-nums">
            © {hasMounted ? new Date().getFullYear() : ""} {APP_NAME} · v{APP_VERSION}
          </p>
        </div>
      </div>
    </footer>
  );
}
