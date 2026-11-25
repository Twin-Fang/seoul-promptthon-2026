"use client";

import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { Card } from "@/design/components/Card";
import { ErrorState } from "@/design/components/ErrorState";
import { SkeletonBlock } from "@/design/components/Skeleton";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { DashboardContent } from "./DashboardContent";
import { toDashboardErrorText } from "./dashboardLabels";
import { DashboardPasswordGate } from "./DashboardPasswordGate";
import { useDashboardSession } from "./useDashboardSession";

/** 재단 대시보드 화면(연회색 바탕): 접근 확인 > (필요하면 비밀번호) > 본문 */
export function DashboardPage() {
  const { sessionState, login, retryAuthCheck } = useDashboardSession();
  useDocumentLanguage("ko");

  return (
    <div lang="ko" className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="dashboard"
        themeToggleLabel="라이트 / 다크 모드 전환"
        travelerScreenLinkLabel="장소 찾기"
        dashboardScreenLinkLabel="재단 대시보드"
        dashboardScreenShortLabel="대시보드"
      />
      <main className="flex-1 bg-canvas-muted">
        {sessionState.phase === "unlocked" ? (
          <DashboardContent />
        ) : (
          <div className="mx-auto w-full max-w-dashboard px-4 py-7 sm:px-6">
            {sessionState.phase === "checking" && (
              <Card>
                <SkeletonBlock label="대시보드 접근을 확인하는 중" />
              </Card>
            )}
            {sessionState.phase === "failed" && (
              <Card>
                <ErrorState
                  title="대시보드에 연결하지 못했습니다"
                  message={toDashboardErrorText(sessionState.apiError)}
                  retryLabel="다시 시도"
                  onRetryRequested={retryAuthCheck}
                />
              </Card>
            )}
            {sessionState.phase === "locked" && (
              <DashboardPasswordGate onLoginRequested={login} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
