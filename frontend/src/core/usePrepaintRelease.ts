"use client";

import { useLayoutEffect } from "react";
import { releasePrepaintHold } from "./prepaintScript";
import { useHasMounted } from "./useHasMounted";

/** 첫 그리기 보류 해제: 브라우저 저장값(언어·결과)으로 그린 직후 본문을 보이게 함 (그 전의 기본 화면은 보이지 않음) */
export function usePrepaintRelease(): void {
  const hasMounted = useHasMounted();
  useLayoutEffect(() => {
    if (hasMounted) {
      releasePrepaintHold();
    }
  }, [hasMounted]);
}
