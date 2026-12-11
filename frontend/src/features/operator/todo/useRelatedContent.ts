"use client";

import { useEffect, useState } from "react";
import { fetchRelatedContent } from "@/api/seoulitOperatorApiClient";
import type { RelatedItem } from "@/api/seoulitOperatorApiTypes";

// 아직 찾는 중(pending)이면 이 간격으로 다시 물음, 최대 이 횟수까지
const PENDING_RETRY_MILLISECONDS = 10_000;
const MAXIMUM_PENDING_RETRY_COUNT = 6;

// loading 찾는 중, ready 보여 줄 콘텐츠 있음, hidden 칸을 숨김(없음·조회 불가·시간 초과·오류)
export type RelatedContentView =
  | { phase: "loading" }
  | { phase: "ready"; items: RelatedItem[] }
  | { phase: "hidden" };

const HIDDEN_VIEW: RelatedContentView = { phase: "hidden" };
const LOADING_VIEW: RelatedContentView = { phase: "loading" };

/** 이름과 같거나 관련된 비짓서울 콘텐츠: 상세 패널을 연 항목(name)만 조회, pending 이면 다시 물음 (name 이 null 이면 조회하지 않고 숨김) */
export function useRelatedContent(name: string | null): RelatedContentView {
  // 이름마다 따로 보관 (다른 항목으로 바뀌면 이전 결과를 보여 주지 않음)
  const [result, setResult] = useState<{
    name: string;
    view: RelatedContentView;
  } | null>(null);

  useEffect(() => {
    if (name === null) {
      return;
    }
    let isCancelled = false;
    let retryTimerId: number | undefined;
    const loadRelatedContent = (retryCount: number) => {
      fetchRelatedContent(name)
        .then((relatedContent) => {
          if (isCancelled) {
            return;
          }
          if (
            relatedContent.status === "pending" &&
            retryCount < MAXIMUM_PENDING_RETRY_COUNT
          ) {
            retryTimerId = window.setTimeout(
              () => loadRelatedContent(retryCount + 1),
              PENDING_RETRY_MILLISECONDS,
            );
            return;
          }
          const hasItems =
            relatedContent.status === "ok" && relatedContent.items.length > 0;
          setResult({
            name,
            view: hasItems
              ? { phase: "ready", items: relatedContent.items }
              : HIDDEN_VIEW,
          });
        })
        .catch(() => {
          if (!isCancelled) {
            setResult({ name, view: HIDDEN_VIEW });
          }
        });
    };
    loadRelatedContent(0);
    return () => {
      isCancelled = true;
      window.clearTimeout(retryTimerId);
    };
  }, [name]);

  if (name === null) {
    return HIDDEN_VIEW;
  }
  return result?.name === name ? result.view : LOADING_VIEW;
}
