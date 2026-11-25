"use client";

import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { ErrorState } from "@/design/components/ErrorState";
import { LoadingState } from "@/design/components/LoadingState";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { DashboardContent } from "./DashboardContent";
import { toDashboardErrorText } from "./dashboardLabels";
import { DashboardPasswordGate } from "./DashboardPasswordGate";
import { useDashboardSession } from "./useDashboardSession";

/** 재단 대시보드 화면: 접근 확인 > (필요하면 비밀번호) > 본문 */
export function DashboardPage() {
  const { sessionState, login, retryAuthCheck } = useDashboardSession();
  useDocumentLanguage("ko");

  return (
    <div lang="ko" className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="dashboard"
        themeToggleLabel="라이트 / 다크 모드 전환"
        travelerScreenLinkLabel="여행자 화면"
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {sessionState.phase === "checking" && (
          <LoadingState message="대시보드 접근을 확인하는 중" />
        )}
        {sessionState.phase === "failed" && (
          <ErrorState
            title="대시보드에 연결하지 못했습니다"
            message={toDashboardErrorText(sessionState.apiError)}
            retryLabel="다시 시도"
            onRetryRequested={retryAuthCheck}
          />
        )}
        {sessionState.phase === "locked" && (
          <DashboardPasswordGate onLoginRequested={login} />
        )}
        {sessionState.phase === "unlocked" && <DashboardContent />}
      </main>
    </div>
  );
}
