"use client";

import { useEffect } from "react";
import { REWRITTEN_ADDRESS_STATE_KEY } from "@/core/resultAddress";

/**
 * 뒤로·앞으로 이동이 "주소만 바꾼 기록"에 닿으면 새로 불러옴
 * 그 기록의 라우터 화면 정보는 이전 주소 것이라, 그대로 두면 주소와 화면이 어긋남
 */
export function RewrittenHistoryReloader() {
  useEffect(() => {
    const onHistoryTraversed = (event: PopStateEvent) => {
      if (event.state?.[REWRITTEN_ADDRESS_STATE_KEY] === true) {
        window.location.reload();
      }
    };
    window.addEventListener("popstate", onHistoryTraversed);
    return () => window.removeEventListener("popstate", onHistoryTraversed);
  }, []);
  return null;
}
