"use client";

import { useEffect, useRef, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { runWithCrossFade } from "@/core/runWithCrossFade";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { Button } from "@/design/components/Button";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AnalysisResultView } from "./AnalysisResultView";
import { isYouTubeLink } from "./isYouTubeLink";
import { toSharedInput, type SharedInput } from "./toSharedInput";
import { TravelerFooter } from "./TravelerFooter";
import { TravelerLanding } from "./TravelerLanding";
import { useAnalysisRunner, type SubmittedInput } from "./useAnalysisRunner";
import {
  VideoSearchForm,
  type VideoSearchFormValues,
} from "./VideoSearchForm";

/** 공유 시트·딥링크로 들어온 입력 (?url=, ?text=, ?title=), 없으면 null */
function readSharedInputFromLocation(): SharedInput | null {
  const query = new URLSearchParams(window.location.search);
  return toSharedInput(
    {
      url: query.get("url"),
      text: query.get("text"),
      title: query.get("title"),
    },
    isYouTubeLink,
  );
}

/** 여행자 화면 본문 (브라우저에서만 그림: 저장된 결과·주소 쿼리를 바로 읽음) */
function TravelerScreen({
  uiLanguage,
}: {
  uiLanguage: UiLanguage;
}) {
  const messages = getTravelerMessages(uiLanguage);
  const { state: runnerState, startAnalysis } = useAnalysisRunner();
  const [sharedInput] = useState(readSharedInputFromLocation);
  const [formValues, setFormValues] = useState<VideoSearchFormValues>(() => ({
    videoUrl:
      sharedInput?.videoUrl ??
      runnerState.completed?.submittedInput.videoUrl ??
      "",
    captionText:
      sharedInput?.captionText ??
      runnerState.completed?.submittedInput.captionText ??
      "",
  }));

  // 공유·딥링크 입력이 있으면 들어오자마자 1회 시작 (주소의 쿼리는 지워 새로고침 재실행 방지)
  const hasAutoStartedRef = useRef(false);
  useEffect(() => {
    if (sharedInput === null || hasAutoStartedRef.current) {
      return;
    }
    hasAutoStartedRef.current = true;
    const remainingQuery = new URLSearchParams(window.location.search);
    for (const sharedQueryName of ["url", "text", "title"]) {
      remainingQuery.delete(sharedQueryName);
    }
    const remainingQueryText = remainingQuery.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${remainingQueryText === "" ? "" : `?${remainingQueryText}`}`,
    );
    void startAnalysis({ ...sharedInput, uiLanguage });
  }, [sharedInput, startAnalysis, uiLanguage]);

  const onAnalysisRequested = (submittedInput: SubmittedInput) => {
    window.scrollTo({ top: 0 });
    void startAnalysis(submittedInput);
  };

  const hasResultView =
    runnerState.isRunning ||
    runnerState.completed !== null ||
    runnerState.lastError !== null;
  const searchForm = (
    <VideoSearchForm
      messages={messages}
      appearance={hasResultView ? "compact" : "hero"}
      formValues={formValues}
      onFormValuesChanged={setFormValues}
      isSubmitting={runnerState.isRunning}
      onAnalysisRequested={(videoUrl, captionText) =>
        onAnalysisRequested({ videoUrl, captionText, uiLanguage })
      }
    />
  );

  return hasResultView ? (
    <>
      <AnalysisResultView
        runnerState={runnerState}
        uiLanguage={uiLanguage}
        messages={messages}
        searchForm={searchForm}
        onAnalysisRequested={onAnalysisRequested}
      />
      <div className="bg-canvas-muted">
        <TravelerFooter messages={messages} />
      </div>
    </>
  ) : (
    <>
      <TravelerLanding messages={messages} searchForm={searchForm} />
      <TravelerFooter messages={messages} hasSiteQrCode />
    </>
  );
}

/** 여행자 화면: 상단 바 + (첫 화면 | 결과 화면), 영어 기본·한국어 전환 */
export function TravelerPage() {
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>("en");
  const messages = getTravelerMessages(uiLanguage);
  const hasMounted = useHasMounted();
  useDocumentLanguage(uiLanguage);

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
            className="sm:h-11 sm:px-6 sm:text-base"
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
      <main className="flex flex-1 flex-col">
        {hasMounted ? (
          <TravelerScreen uiLanguage={uiLanguage} />
        ) : (
          // 서버 렌더·첫 수화: 입력 없는 첫 화면 틀 (검색 엔진·느린 기기용)
          <TravelerLanding messages={messages} searchForm={null} />
        )}
      </main>
    </div>
  );
}
