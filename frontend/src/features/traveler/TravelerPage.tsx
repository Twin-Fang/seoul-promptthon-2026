"use client";

import { useEffect, useRef, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import {
  removeLegacySectionHash,
  rewriteAddressPath,
} from "@/core/resultAddress";
import { HOME_PATH, toSharedResultPath } from "@/core/routes";
import { runWithCrossFade } from "@/core/runWithCrossFade";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { useHasScrolledPastTop } from "@/core/useHasScrolledPastTop";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useUiLanguage } from "@/core/useUiLanguage";
import {
  getBrowserSessionStorage,
  removeSessionSnapshot,
} from "@/core/sessionSnapshot";
import { LAST_ANALYSIS_STORAGE_KEY } from "@/core/storageKeys";
import { Button } from "@/design/components/Button";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { toFloatingBarSurfaceClassName } from "@/design/floatingBarSurface";
import { joinClassNames } from "@/design/joinClassNames";
import { HomeLanding } from "@/features/home/HomeLanding";
import { ProfileDialog } from "@/features/profile/ProfileDialog";
import { hasAnsweredProfileDialog } from "@/features/profile/travelerProfileStorage";
import { TravelerHomeLink } from "@/features/shared/TravelerHomeLink";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { AnalysisResultView } from "./AnalysisResultView";
import { isYouTubeLink } from "./isYouTubeLink";
import { toSharedInput, type SharedInput } from "./toSharedInput";
import { TravelerFooter } from "./TravelerFooter";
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
  onLanguageToggleRequested,
  onNewSearchRequested,
}: {
  uiLanguage: UiLanguage;
  onLanguageToggleRequested: () => void;
  // 결과를 지우고 첫 화면으로
  onNewSearchRequested: () => void;
}) {
  const messages = getTravelerMessages(uiLanguage);
  const {
    state: runnerState,
    startAnalysis,
    mergeTimeline,
  } = useAnalysisRunner();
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

  // 주소 = 보이는 결과: 분석 중 `/`, 결과가 있으면 `/r/{shareId}` (실패하면 이전 결과 주소로)
  const shownShareId = runnerState.completed?.analysis.shareId ?? null;
  const resultAddressPath = runnerState.isRunning
    ? HOME_PATH
    : shownShareId && toSharedResultPath(shownShareId);
  useEffect(() => {
    if (resultAddressPath) {
      rewriteAddressPath(resultAddressPath);
    }
  }, [resultAddressPath]);

  const onAnalysisRequested = (submittedInput: SubmittedInput) => {
    window.scrollTo({ top: 0 });
    void startAnalysis(submittedInput);
  };

  // 홈에서 누른 검색: 처음 한 번만 내 정보 창을 거친 뒤 시작 (null 이면 창 닫힘)
  const [pendingSearch, setPendingSearch] = useState<SubmittedInput | null>(null);
  const startHomeSearch = (search: SubmittedInput) => {
    // 결과 화면 입력 줄에 같은 값이 남게
    setFormValues({
      videoUrl: search.videoUrl ?? "",
      captionText: search.captionText ?? "",
    });
    onAnalysisRequested(search);
  };
  // 내 정보 창에 이미 답했으면 바로 시작
  const onHomeSearchRequested = (search: SubmittedInput) => {
    if (hasAnsweredProfileDialog()) {
      startHomeSearch(search);
    } else {
      setPendingSearch(search);
    }
  };
  const onProfileConfirmed = () => {
    if (pendingSearch === null) {
      return;
    }
    setPendingSearch(null);
    startHomeSearch(pendingSearch);
  };

  // 결과 구역 메뉴가 그려질 머리줄 자리
  const [menuSlot, setMenuSlot] = useState<HTMLElement | null>(null);

  // 스크롤하면 입력 줄이 반투명 블러 알약으로 전환
  const isScrolled = useHasScrolledPastTop();
  const hasResultView =
    runnerState.isRunning ||
    runnerState.completed !== null ||
    runnerState.lastError !== null;
  return hasResultView ? (
    <>
      <div
        className={joinClassNames(
          "z-40 mx-auto w-full max-w-result px-4 py-3 sm:px-8 lg:sticky lg:top-3",
          toFloatingBarSurfaceClassName(isScrolled),
        )}
      >
        <VideoSearchForm
          messages={messages}
          appearance="compact"
          formValues={formValues}
          onFormValuesChanged={setFormValues}
          isSubmitting={runnerState.isRunning}
          onAnalysisRequested={(videoUrl, captionText) =>
            onAnalysisRequested({ videoUrl, captionText, uiLanguage })
          }
          leading={
            <>
              <TravelerHomeLink onTravelerHomeRequested={onNewSearchRequested}>
                <SeoulitLogo className="h-5 text-text" />
              </TravelerHomeLink>
              {/* 좁은 화면에서는 아래 줄, 넓은 화면에서는 가운데 */}
              <div ref={setMenuSlot} className="order-last w-full min-w-0 2xl:order-none 2xl:w-auto 2xl:flex-1" />
            </>
          }
          trailing={
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <ThemeToggle label={messages.themeToggleLabel} />
              <Button variant="outline" size="small" onClick={onLanguageToggleRequested}>
                {messages.languageToggleLabel}
              </Button>
            </div>
          }
        />
      </div>
      <AnalysisResultView
        menuSlot={menuSlot}
        runnerState={runnerState}
        uiLanguage={uiLanguage}
        messages={messages}
        onAnalysisRequested={onAnalysisRequested}
        onTimelineArrived={mergeTimeline}
      />
      <TravelerFooter messages={messages} />
    </>
  ) : (
    <>
      <HomeLanding
        messages={messages}
        onLanguageToggleRequested={onLanguageToggleRequested}
        onSearchRequested={(videoUrl, captionText) =>
          onHomeSearchRequested({ videoUrl, captionText, uiLanguage })
        }
      />
      <TravelerFooter messages={messages} hasSiteQrCode />
      <ProfileDialog
        isOpen={pendingSearch !== null}
        uiLanguage={uiLanguage}
        onConfirmed={onProfileConfirmed}
        onCloseRequested={() => setPendingSearch(null)}
      />
    </>
  );
}

/** 여행자 화면: 홈 | (상단 바 + 결과 화면), 영어 기본·한국어 전환(고른 언어는 보관) */
export function TravelerPage() {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const messages = getTravelerMessages(uiLanguage);
  const hasMounted = useHasMounted();
  // 첫 화면으로 되돌린 횟수: 바뀌면 본문을 새로 그려 결과·입력을 비움
  const [landingResetCount, setLandingResetCount] = useState(0);
  useDocumentLanguage(uiLanguage);

  usePrepaintRelease();
  useEffect(removeLegacySectionHash, []);

  const onLanguageToggleRequested = () =>
    runWithCrossFade(() => setUiLanguage(uiLanguage === "en" ? "ko" : "en"));

  // 로고·"장소 찾기"·"새로 찾기": 보관한 결과를 지우고 첫 화면으로
  const onLandingRequested = () => {
    removeSessionSnapshot(getBrowserSessionStorage(), LAST_ANALYSIS_STORAGE_KEY);
    setLandingResetCount((previousCount) => previousCount + 1);
    window.scrollTo({ top: 0 });
  };

  return (
    <div
      lang={uiLanguage}
      data-prepaint-hidden
      className="flex min-h-full flex-1 flex-col"
    >
      <main className="flex flex-1 flex-col">
        {hasMounted ? (
          <TravelerScreen
            key={landingResetCount}
            uiLanguage={uiLanguage}
            onLanguageToggleRequested={onLanguageToggleRequested}
            onNewSearchRequested={onLandingRequested}
          />
        ) : (
          // 서버 렌더·첫 수화: 입력 없는 첫 화면 틀 (검색 엔진·느린 기기용)
          <HomeLanding
            messages={messages}
            onLanguageToggleRequested={onLanguageToggleRequested}
          />
        )}
      </main>
    </div>
  );
}
