"use client";

import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { DashboardContent } from "./DashboardContent";

/** 재단 대시보드 화면(종이 바탕): 상단 바 > 본문 (인증 없이 바로 표시) */
export function DashboardPage() {
  // 본문은 브라우저에서만 그림 (주소 쿼리·sessionStorage 를 시작 때 읽음)
  const hasMounted = useHasMounted();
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
      <main className="flex-1 bg-canvas">
        {hasMounted && <DashboardContent />}
      </main>
    </div>
  );
}
