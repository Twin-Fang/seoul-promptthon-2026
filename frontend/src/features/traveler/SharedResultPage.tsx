"use client";

import { useEffect, useState } from "react";
import { fetchSharedAnalysis } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { runWithCrossFade } from "@/core/runWithCrossFade";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { LinkButton } from "@/design/components/LinkButton";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { ResultSkeleton } from "./ResultSkeleton";
import { ResultSummaryBand } from "./ResultSummaryBand";
import { ShareActions } from "./ShareActions";
import { toTravelerErrorText } from "./toTravelerErrorText";
import { TravelerFooter } from "./TravelerFooter";

type SharedResultViewState =
  | { phase: "loading" }
  | { phase: "loaded"; analysis: AnalysisResponse }
  | { phase: "failed"; apiError: SeoulitApiError };

interface SharedResultPageProps {
  shareId: string;
}

/** 공유 결과 화면 (/r/{shareId}): 저장된 결과를 읽기 전용으로, 내 영상으로 해 보기 버튼 */
export function SharedResultPage({ shareId }: SharedResultPageProps) {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const [reloadCount, setReloadCount] = useState(0);
  const [viewState, setViewState] = useState<SharedResultViewState>({
    phase: "loading",
  });
  const messages = getTravelerMessages(uiLanguage);
  useDocumentLanguage(uiLanguage);
  usePrepaintRelease();

  useEffect(() => {
    let isCancelled = false;
    fetchSharedAnalysis(shareId)
      .then((analysis) => {
        if (!isCancelled) {
          setViewState({ phase: "loaded", analysis });
        }
      })
      .catch((caughtError) => {
        if (!isCancelled) {
          setViewState({
            phase: "failed",
            apiError: toSeoulitApiError(caughtError),
          });
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [shareId, reloadCount]);

  const tryYourOwnVideoButton = (
    <LinkButton href="/" variant="primary">
      {messages.tryYourOwnVideoButton}
    </LinkButton>
  );

  return (
    <div
      lang={uiLanguage}
      data-prepaint-hidden
      className="flex min-h-full flex-1 flex-col"
    >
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
        {viewState.phase === "loaded" && (
          <ResultSummaryBand analysis={viewState.analysis} messages={messages} />
        )}
        <div className="mx-auto flex w-full max-w-landing flex-col gap-7 px-4 py-7 sm:px-6">
          {viewState.phase === "loading" && (
            <ResultSkeleton label={messages.sharedResultLoadingText} />
          )}
          {viewState.phase === "failed" && (
            <Card>
              {viewState.apiError.code === "NOT_FOUND" ? (
                <EmptyState
                  title={messages.sharedResultMissingTitle}
                  description={messages.sharedResultMissingDescription}
                  action={tryYourOwnVideoButton}
                />
              ) : (
                <ErrorState
                  title={messages.errorTitle}
                  message={toTravelerErrorText(viewState.apiError, messages)}
                  retryLabel={messages.retryLabel}
                  onRetryRequested={() => {
                    setViewState({ phase: "loading" });
                    setReloadCount((previousCount) => previousCount + 1);
                  }}
                />
              )}
            </Card>
          )}
          {viewState.phase === "loaded" && (
            <>
              <InlineStatus tone="info" isMuted action={tryYourOwnVideoButton}>
                {messages.formatSharedResultNotice(
                  viewState.analysis.createdAt
                    ? formatSeoulDateTime(viewState.analysis.createdAt)
                    : null,
                )}
              </InlineStatus>
              <AnalysisResultCards
                analysis={viewState.analysis}
                hasSubmittedCaption
                messages={messages}
                isReadOnly
                headerActions={
                  <ShareActions
                    shareId={shareId}
                    placeNames={viewState.analysis.places.map(
                      (place) => place.displayName,
                    )}
                    messages={messages}
                  />
                }
              />
            </>
          )}
        </div>
      </main>
      <TravelerFooter messages={messages} />
    </div>
  );
}
