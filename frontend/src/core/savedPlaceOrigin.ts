"use client";

import { createContext } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 하트가 눌린 결과 화면: 어떤 분석(영상)인지, 어떤 화면 언어인지 */
export const SavedPlaceOriginContext = createContext<{ shareId: string | null; uiLanguage: UiLanguage | null }>({
  shareId: null,
  uiLanguage: null,
});
