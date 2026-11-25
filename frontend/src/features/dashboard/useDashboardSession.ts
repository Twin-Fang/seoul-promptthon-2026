"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchDashboardAuthStatus,
  loginToDashboard,
  readAdminToken,
  subscribeToUnauthorized,
} from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";

// 대시보드 접근 상태 4개: 확인 중, 잠김, 열림, 확인 실패
export type DashboardSessionState =
  | { phase: "checking" }
  | { phase: "locked" }
  | { phase: "unlocked" }
  | { phase: "failed"; apiError: SeoulitApiError };

interface DashboardSession {
  sessionState: DashboardSessionState;
  // 성공하면 열림, 실패하면 오류를 던짐
  login: (password: string) => Promise<void>;
  retryAuthCheck: () => void;
}

/** 대시보드 접근 관리: 비밀번호 필요 여부 확인 > 로그인 > 401 시 다시 잠금 */
export function useDashboardSession(): DashboardSession {
  const [sessionState, setSessionState] = useState<DashboardSessionState>({
    phase: "checking",
  });
  const [authCheckCount, setAuthCheckCount] = useState(0);

  // 비밀번호 필요 여부 확인 (저장된 토큰이 있으면 바로 열림)
  useEffect(() => {
    let isCancelled = false;
    fetchDashboardAuthStatus()
      .then((authStatus) => {
        if (isCancelled) {
          return;
        }
        const isUnlocked =
          !authStatus.isPasswordRequired || readAdminToken() !== null;
        setSessionState({ phase: isUnlocked ? "unlocked" : "locked" });
      })
      .catch((caughtError) => {
        if (!isCancelled) {
          setSessionState({
            phase: "failed",
            apiError: toSeoulitApiError(caughtError),
          });
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [authCheckCount]);

  // 토큰 만료 등 401 > 잠금 화면으로
  useEffect(
    () => subscribeToUnauthorized(() => setSessionState({ phase: "locked" })),
    [],
  );

  const login = useCallback(async (password: string) => {
    await loginToDashboard(password);
    setSessionState({ phase: "unlocked" });
  }, []);

  const retryAuthCheck = useCallback(() => {
    setSessionState({ phase: "checking" });
    setAuthCheckCount((previousCount) => previousCount + 1);
  }, []);

  return { sessionState, login, retryAuthCheck };
}
