"use client";

import { useEffect } from "react";
import { runWithCrossFade } from "@/core/runWithCrossFade";
import { Icon } from "./Icon";

// localStorage: 사용자가 고른 화면 모드 (light, dark)
const THEME_STORAGE_KEY = "seoulit.theme";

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

/** 화면 모드 전환: 라이트 <-> 다크, 교차 페이드 (고르지 않으면 시스템 설정) */
export function ThemeToggle({ label }: ThemeToggleProps) {
  // 저장된 선택 복원
  useEffect(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark") {
      document.documentElement.dataset.theme = storedTheme;
    }
  }, []);

  const onThemeTogglePressed = () => {
    const nextTheme: ThemeName =
      readEffectiveTheme() === "dark" ? "light" : "dark";
    runWithCrossFade(() => {
      document.documentElement.dataset.theme = nextTheme;
    });
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onThemeTogglePressed}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-text transition-[background-color,transform] duration-(--seoulit-duration-fast) ease-spring hover:bg-surface-muted active:scale-[0.98]"
    >
      <Icon name="theme" className="size-5" />
    </button>
  );
}
