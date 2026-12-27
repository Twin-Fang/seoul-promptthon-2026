import { useEffect, useState } from "react";
import { fetchSharedAnalysis } from "@/api/seoulitApiClient";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { isWaitingForTranslation } from "@/core/hasKoreanOfficialText";
import type { UiLanguage } from "@/core/uiLanguages";

// 뒤에서 번역하는 시간을 기다린 뒤 다시 읽는 간격과 최대 횟수
const REFRESH_DELAY_MILLISECONDS = 8000;
const MAXIMUM_REFRESH_COUNT = 3;

/**
 * 번역을 기다리는 결과(공유 결과·내 분석 결과 공통)를 몇 번 조용히 다시 읽어 장소 글만 바꿈 (분석은 다시 제출하지 않음, 실패하면 그대로 둠)
 * 결과·언어가 바뀌거나 화면을 떠나면 남은 재조회는 멈추고 횟수도 새로 셈, analysis가 null이면 쉼
 */
export function useTranslationRefresh(
  analysis: AnalysisResponse | null,
  uiLanguage: UiLanguage,
  onRefreshed: (shareId: string, refreshedAnalysis: AnalysisResponse) => void,
) {
  const shareId = analysis?.shareId ?? null;
  const refreshKey = `${shareId}:${uiLanguage}`;
  const [refreshProgress, setRefreshProgress] = useState({ key: refreshKey, count: 0 });
  const refreshCount = refreshProgress.key === refreshKey ? refreshProgress.count : 0;
  const isWaiting = shareId !== null && isWaitingForTranslation(analysis, uiLanguage);

  useEffect(() => {
    if (!isWaiting || shareId === null || refreshCount >= MAXIMUM_REFRESH_COUNT) {
      return;
    }
    let isCancelled = false;
    const timerId = setTimeout(() => {
      fetchSharedAnalysis(shareId)
        .then((refreshedAnalysis) => {
          if (!isCancelled) {
            onRefreshed(shareId, refreshedAnalysis);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (!isCancelled) {
            setRefreshProgress({ key: refreshKey, count: refreshCount + 1 });
          }
        });
    }, REFRESH_DELAY_MILLISECONDS);
    return () => {
      isCancelled = true;
      clearTimeout(timerId);
    };
  }, [isWaiting, shareId, refreshKey, refreshCount, onRefreshed]);
}
