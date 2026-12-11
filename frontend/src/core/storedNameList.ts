"use client";

import { useSyncExternalStore } from "react";

// localStorage 의 이름 목록(JSON 배열) 읽기·쓰기. 같은 화면의 구독자는 바로 갱신
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const readRawValue = (storageKey: string) => {
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
};

// 저장 글 쓰기 + 구독자 알림
export function writeStoredText(storageKey: string, text: string) {
  try {
    window.localStorage.setItem(storageKey, text);
  } catch {
    // 저장소를 못 쓰는 브라우저: 값이 바뀌지 않음
  }
  listeners.forEach((listener) => listener());
}

export const readStoredText = readRawValue;

export function useStoredText(storageKey: string): string {
  return useSyncExternalStore(subscribe, () => readRawValue(storageKey), () => "[]");
}

function parseNames(rawValue: string): string[] {
  try {
    const parsed: unknown = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export const readStoredNameList = (storageKey: string) => parseNames(readRawValue(storageKey));

export function writeStoredNameList(storageKey: string, names: string[]) {
  writeStoredText(storageKey, JSON.stringify(names));
}

export function useStoredNameList(storageKey: string): string[] {
  return parseNames(useStoredText(storageKey));
}
