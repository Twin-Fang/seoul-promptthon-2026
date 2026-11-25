"use client";

import { runWithCrossFade } from "@/core/runWithCrossFade";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { EmptyState } from "@/design/components/EmptyState";
import { LinkButton } from "@/design/components/LinkButton";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AppTopBar } from "./AppTopBar";

// general 없는 주소, sharedResult 없는(보관 기간이 지난) 공유 결과
type NotFoundKind = "general" | "sharedResult";

interface NotFoundPageProps {
  kind?: NotFoundKind;
}

/** 없는 페이지 화면: 상단 바 + 빈 도장 자리 + 이유 + 첫 화면으로 가는 버튼 (화면 언어는 보관한 선택) */
export function NotFoundPage({ kind = "general" }: NotFoundPageProps) {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const messages = getTravelerMessages(uiLanguage);
  useDocumentLanguage(uiLanguage);
  const isSharedResult = kind === "sharedResult";

  return (
    <div lang={uiLanguage} className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="traveler"
        themeToggleLabel={messages.themeToggleLabel}
        travelerScreenLinkLabel={messages.travelerScreenLinkLabel}
        dashboardScreenLinkLabel={messages.dashboardScreenLinkLabel}
        dashboardScreenShortLabel={messages.dashboardScreenShortLabel}
        trailingContent={
          <Button
            variant="outline"
            size="small"
            className="sm:h-10 sm:px-5"
            onClick={() =>
              runWithCrossFade(() =>
                setUiLanguage(uiLanguage === "en" ? "ko" : "en"),
              )
            }
          >
            {messages.languageToggleLabel}
          </Button>
        }
      />
      <main className="flex-1 bg-canvas">
        <div className="mx-auto w-full max-w-landing px-4 py-12 sm:px-6 sm:py-16">
          <Card>
            <EmptyState
              title={
                isSharedResult
                  ? messages.sharedResultMissingTitle
                  : messages.notFoundTitle
              }
              description={
                isSharedResult
                  ? messages.sharedResultMissingDescription
                  : messages.notFoundDescription
              }
              action={
                <LinkButton href="/" variant="primary">
                  {isSharedResult
                    ? messages.tryYourOwnVideoButton
                    : messages.notFoundHomeButton}
                </LinkButton>
              }
            />
          </Card>
        </div>
      </main>
    </div>
  );
}
