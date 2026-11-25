"use client";

import { useEffect } from "react";

/** 문서 언어 맞춤: html lang 을 현재 화면 언어로 (화면 낭독기·번역 도구용) */
export function useDocumentLanguage(languageCode: string): void {
  useEffect(() => {
    document.documentElement.lang = languageCode;
  }, [languageCode]);
}
