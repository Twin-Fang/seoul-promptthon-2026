"use client";

import { saveAdminToken, useIsAdminSignedIn } from "@/core/adminSessionStore";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { Button } from "@/design/components/Button";
import { AdminLoginForm } from "@/features/admin/AdminLoginForm";
import { OperatorShell } from "@/features/operator/OperatorShell";
import { AppTopBar } from "@/features/shared/AppTopBar";

/** 재단 관리자 화면(종이 바탕): 상단 바 > 로그인 전에는 로그인 폼, 후에는 운영자 화면 틀(사이드바 + 할 일·기존 구역) */
export function DashboardPage() {
  // 본문은 브라우저에서만 그림 (주소 쿼리·sessionStorage 를 시작 때 읽음)
  const hasMounted = useHasMounted();
  const isSignedIn = useIsAdminSignedIn();
  useDocumentLanguage("ko");

  return (
    <div lang="ko" className="flex min-h-full flex-1 flex-col">
      <AppTopBar
        currentScreen="admin"
        themeToggleLabel="라이트 / 다크 모드 전환"
        travelerScreenLinkLabel="장소 찾기"
        trailingContent={
          isSignedIn && (
            <Button
              variant="outline"
              size="small"
              className="sm:h-10 sm:px-5"
              onClick={() => saveAdminToken(null)}
            >
              로그아웃
            </Button>
          )
        }
      />
      <main className="flex-1 bg-canvas">
        {hasMounted &&
          (isSignedIn ? <OperatorShell /> : <AdminLoginForm />)}
      </main>
    </div>
  );
}
