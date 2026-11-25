"use client";

import { useEffect } from "react";
import { Button } from "./Button";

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

/** 화면 모드 전환: 라이트 <-> 다크 (고르지 않으면 시스템 설정) */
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
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  };

  return (
    <Button
      variant="ghost"
      size="small"
      aria-label={label}
      title={label}
      onClick={onThemeTogglePressed}
    >
      <span aria-hidden>◐</span>
    </Button>
  );
}
