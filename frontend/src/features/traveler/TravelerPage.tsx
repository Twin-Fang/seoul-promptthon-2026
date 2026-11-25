"use client";

import { useState } from "react";
import { createAnalysis } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { AnalysisResponse, UiLanguage } from "@/api/seoulitApiTypes";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { ErrorState } from "@/design/components/ErrorState";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AnalysisResult } from "./AnalysisResult";
import { PipelineProgress } from "./PipelineProgress";
import { toTravelerErrorText } from "./toTravelerErrorText";
import { VideoSearchForm } from "./VideoSearchForm";

// 분석 화면 상태 4개: 대기, 진행, 성공, 실패
type AnalysisViewState =
  | { phase: "idle" }
  | { phase: "loading" }
  | {
      phase: "succeeded";
      analysis: AnalysisResponse;
      // 이 결과를 만든 입력과 언어 (다른 언어로 다시 찾기용)
      submittedInput: SubmittedInput;
    }
  | { phase: "failed"; apiError: SeoulitApiError };

interface SubmittedInput {
  videoUrl: string | null;
  captionText: string | null;
  uiLanguage: UiLanguage;
}

/** 여행자 화면: 소개 > 입력 폼 > 진행 표시 > 결과 (영어 기본, 한국어 전환) */
export function TravelerPage() {
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>("en");
  const [viewState, setViewState] = useState<AnalysisViewState>({
    phase: "idle",
  });
  const messages = getTravelerMessages(uiLanguage);
  useDocumentLanguage(uiLanguage);

  const runAnalysis = async (submittedInput: SubmittedInput) => {
    setViewState({ phase: "loading" });
    try {
      const analysis = await createAnalysis({
        url: submittedInput.videoUrl,
        captionText: submittedInput.captionText,
        uiLanguage: submittedInput.uiLanguage,
      });
      setViewState({ phase: "succeeded", analysis, submittedInput });
    } catch (caughtError) {
      setViewState({
        phase: "failed",
        apiError: toSeoulitApiError(caughtError),
      });
    }
  };

  const onAnalysisRequested = (
    videoUrl: string | null,
    captionText: string | null,
  ) => runAnalysis({ videoUrl, captionText, uiLanguage });

  const onLanguageTogglePressed = () =>
    setUiLanguage(uiLanguage === "en" ? "ko" : "en");

  // 결과가 다른 언어로 만들어졌으면 다시 찾기 안내 (LLM 비용 때문에 자동 재실행 안 함)
  const hasResultInOtherLanguage =
    viewState.phase === "succeeded" &&
    viewState.submittedInput.uiLanguage !== uiLanguage;

  return (
    <div lang={uiLanguage} className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="traveler"
        themeToggleLabel={messages.themeToggleLabel}
        travelerScreenLinkLabel={messages.travelerScreenLinkLabel}
        trailingContent={
          <Button
            variant="ghost"
            size="small"
            onClick={onLanguageTogglePressed}
          >
            {messages.languageToggleLabel}
          </Button>
        }
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6 sm:py-16">
        <section className="flex flex-col gap-4">
          <p className="text-xs font-bold tracking-widest text-accent uppercase">
            {messages.heroEyebrow}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-balance text-text sm:text-4xl">
            {messages.heroTitle}
          </h1>
          <p className="max-w-2xl text-base text-text-muted">
            {messages.heroDescription}
          </p>
        </section>

        <VideoSearchForm
          messages={messages}
          isSubmitting={viewState.phase === "loading"}
          onAnalysisRequested={onAnalysisRequested}
        />

        {viewState.phase === "loading" && (
          <PipelineProgress messages={messages} />
        )}
        {viewState.phase === "failed" && (
          <ErrorState
            title={messages.errorTitle}
            message={toTravelerErrorText(viewState.apiError, messages)}
          />
        )}
        {viewState.phase === "succeeded" && hasResultInOtherLanguage && (
          <div className="flex flex-wrap items-center gap-3">
            <InlineStatus tone="info" isMuted>
              {messages.resultLanguageNotice}
            </InlineStatus>
            <Button
              variant="secondary"
              size="small"
              onClick={() =>
                runAnalysis({ ...viewState.submittedInput, uiLanguage })
              }
            >
              {messages.searchAgainInThisLanguageButton}
            </Button>
          </div>
        )}
        {viewState.phase === "succeeded" && (
          <AnalysisResult
            analysis={viewState.analysis}
            hasSubmittedCaption={viewState.submittedInput.captionText !== null}
            messages={messages}
          />
        )}
      </main>

      <footer className="border-t border-border px-4 py-6 text-center text-xs text-text-subtle sm:px-6">
        {messages.footerText}
      </footer>
    </div>
  );
}
