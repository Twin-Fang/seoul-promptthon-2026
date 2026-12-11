"use client";

import { runWithCrossFade } from "@/core/runWithCrossFade";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { getPrivacyMessages } from "@/i18n/privacyMessages";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";

/** 개인정보처리방침 화면: 상단 바 > 제목, 초안 안내 > 항목별 본문 (화면 언어는 보관한 선택) */
export function PrivacyPolicyPage() {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const travelerMessages = getTravelerMessages(uiLanguage);
  const messages = getPrivacyMessages(uiLanguage);
  useDocumentLanguage(uiLanguage);

  return (
    <div lang={uiLanguage} className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="traveler"
        themeToggleLabel={travelerMessages.themeToggleLabel}
        travelerScreenLinkLabel={travelerMessages.travelerScreenLinkLabel}
        trailingContent={
          <Button
            variant="outline"
            size="small"
            className="sm:h-10 sm:px-5"
            onClick={() => runWithCrossFade(() => setUiLanguage(uiLanguage === "en" ? "ko" : "en"))}
          >
            {travelerMessages.languageToggleLabel}
          </Button>
        }
      />
      <main className="flex-1 bg-canvas">
        <div className="mx-auto w-full max-w-form px-4 py-8 sm:py-12">
          <Card>
            <article className="flex flex-col gap-7 break-words">
              <header>
                <h1 className="font-display text-title text-text">{messages.title}</h1>
                <p className="mt-2 text-sm text-text-muted">{messages.draftNotice}</p>
              </header>
              {messages.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="mb-2 text-base font-semibold text-text">{section.heading}</h2>
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base text-text-muted">
                    {section.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </article>
          </Card>
        </div>
      </main>
    </div>
  );
}
