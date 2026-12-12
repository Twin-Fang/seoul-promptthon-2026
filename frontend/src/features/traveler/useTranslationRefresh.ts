import { useEffect, useState } from "react";
import { fetchSharedAnalysis } from "@/api/seoulitApiClient";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { hasKoreanOfficialText } from "@/core/hasKoreanOfficialText";
import type { UiLanguage } from "@/core/uiLanguages";

// 뒤에서 번역하는 시간을 기다린 뒤 다시 읽는 간격과 최대 횟수
const REFRESH_DELAY_MILLISECONDS = 8000;
const MAXIMUM_REFRESH_COUNT = 3;

/** 화면 언어가 한국어가 아닌데 공식 정보 글에 한글이 남았으면, 번역이 끝날 때까지 몇 번 조용히 다시 읽어 결과를 바꿈 (실패하면 그대로 둠) */
export function useTranslationRefresh(
  shareId: string,
  analysis: AnalysisResponse | null,
  uiLanguage: UiLanguage,
  onRefreshed: (refreshedAnalysis: AnalysisResponse) => void,
) {
  const [refreshCount, setRefreshCount] = useState(0);
  const hasKoreanText = !!analysis?.places.some((place) => place.official && hasKoreanOfficialText(place.official, uiLanguage));

  useEffect(() => {
    if (!hasKoreanText || refreshCount >= MAXIMUM_REFRESH_COUNT) {
      return;
    }
    let isCancelled = false;
    const timerId = setTimeout(() => {
      fetchSharedAnalysis(shareId)
        .then((refreshedAnalysis) => {
          if (!isCancelled) {
            onRefreshed(refreshedAnalysis);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (!isCancelled) {
            setRefreshCount((previousCount) => previousCount + 1);
          }
        });
    }, REFRESH_DELAY_MILLISECONDS);
    return () => {
      isCancelled = true;
      clearTimeout(timerId);
    };
  }, [hasKoreanText, refreshCount, shareId, onRefreshed]);
}
