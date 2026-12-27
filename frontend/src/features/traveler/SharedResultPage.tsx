"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSharedAnalysis } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { removeLegacySectionHash } from "@/core/resultAddress";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Card } from "@/design/components/Card";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { LinkButton } from "@/design/components/LinkButton";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { ResultSkeleton } from "./ResultSkeleton";
import { SharedResultHeader } from "./SharedResultHeader";
import { toTravelerErrorText } from "./toTravelerErrorText";
import { TravelerFooter } from "./TravelerFooter";
import { mergeTranslatedPlaces } from "@/core/mergeTranslatedPlaces";
import { useTranslationRefresh } from "./useTranslationRefresh";

type SharedResultViewState =
  | { phase: "loading" }
  | { phase: "loaded"; analysis: AnalysisResponse }
  | { phase: "failed"; apiError: SeoulitApiError };

interface SharedResultPageProps {
  shareId: string;
}

/** 공유 결과 화면 (/r/{shareId}): 저장된 결과를 읽기 전용으로, 내 영상으로 해 보기 버튼 */
export function SharedResultPage({ shareId }: SharedResultPageProps) {
  const [uiLanguage] = useUiLanguage();
  const [reloadCount, setReloadCount] = useState(0);
  const [viewState, setViewState] = useState<SharedResultViewState>({
    phase: "loading",
  });
  // 결과 구역 메뉴가 그려질 머리줄 자리 (본인 결과 화면과 같은 알약 머리줄)
  const [menuSlot, setMenuSlot] = useState<HTMLElement | null>(null);
  const messages = getTravelerMessages(uiLanguage);
  useDocumentLanguage(uiLanguage);
  usePrepaintRelease();
  useEffect(removeLegacySectionHash, []);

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

  // 번역이 뒤에서 끝나길 기다리는 동안 장소 글만 조용히 바꿈 (로딩 화면으로 돌아가지 않음)
  const onTranslationRefreshed = useCallback(
    (_shareId: string, refreshed: AnalysisResponse) =>
      setViewState((previousState) =>
        previousState.phase === "loaded"
          ? { phase: "loaded", analysis: mergeTranslatedPlaces(previousState.analysis, refreshed) }
          : previousState,
      ),
    [],
  );
  useTranslationRefresh(
    viewState.phase === "loaded" ? viewState.analysis : null,
    uiLanguage,
    onTranslationRefreshed,
  );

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
      <SharedResultHeader messages={messages} menuSlotRef={setMenuSlot} />
      <main className="flex-1 bg-canvas">
        <div className="mx-auto flex w-full max-w-result flex-col gap-7 px-4 py-7 sm:px-8 lg:px-20">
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
                messages={messages}
                menuSlot={menuSlot}
              />
            </>
          )}
        </div>
      </main>
      <TravelerFooter messages={messages} />
    </div>
  );
}
