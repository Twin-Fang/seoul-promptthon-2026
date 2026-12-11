"use client";

import { fetchSeoulCards } from "@/api/seoulitApiClient";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { useCachedRequest } from "./usePlaceInfo";

const NO_CARDS: SeoulCard[] = [];

/** 대기 화면의 서울 소식 카드 (기다리는 동안만 조회, 불러오는 중·실패면 빈 목록) */
export function useSeoulCards(uiLanguage: UiLanguage, isEnabled: boolean): SeoulCard[] {
  const { result } = useCachedRequest(isEnabled ? `seoul-cards:${uiLanguage}` : null, () =>
    fetchSeoulCards(uiLanguage),
  );
  return result ?? NO_CARDS;
}
