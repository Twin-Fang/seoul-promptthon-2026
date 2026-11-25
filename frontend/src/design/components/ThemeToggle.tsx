"use client";

import { runWithCrossFade } from "@/core/runWithCrossFade";
import { THEME_STORAGE_KEY } from "@/core/storageKeys";
import { Icon } from "./Icon";

type ThemeName = "light" | "dark";

function readEffectiveTheme(): ThemeName {
  const selectedTheme = document.documentElement.dataset.theme;
  if (selectedTheme === "light" || selectedTheme === "dark") {
    return selectedTheme;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

interface ThemeToggleProps {
  label: string;
}

/** 화면 모드 전환: 라이트 <-> 다크, 교차 페이드 (고르지 않으면 시스템 설정, 저장된 선택은 prepaintScript 가 첫 그리기 전에 적용) */
export function ThemeToggle({ label }: ThemeToggleProps) {
  const onThemeTogglePressed = () => {
    const nextTheme: ThemeName =
      readEffectiveTheme() === "dark" ? "light" : "dark";
    runWithCrossFade(() => {
      document.documentElement.dataset.theme = nextTheme;
    });
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 적용
    }
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onThemeTogglePressed}
      className="flex size-11 shrink-0 items-center justify-center rounded-sm text-text transition-[background-color,transform] duration-(--seoulit-duration-fast) ease-spring hover:bg-surface-muted active:scale-[0.98]"
    >
      <Icon name="theme" className="size-5" />
    </button>
  );
}
