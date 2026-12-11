"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { runWithCrossFade } from "@/core/runWithCrossFade";
import { toHtmlLang, toNativeLanguageName, UI_LANGUAGES } from "@/core/uiLanguages";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { headerMessages } from "@/i18n/headerMessages";

/** 지구본 버튼 > 언어 목록: 현재 언어 체크, 방향키 이동, Esc·바깥 클릭·초점 이탈로 닫힘 */
export function LanguageMenu({ buttonClassName }: { buttonClassName: string }) {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { languageLabel } = headerMessages[uiLanguage];

  const readOptions = () => [...(rootRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [])];

  // 열리면 현재 언어에 초점, 바깥을 누르면 닫음
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    rootRef.current?.querySelector<HTMLButtonElement>("[aria-checked=true]")?.focus();
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [isOpen]);

  const closeToButton = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyPressed = (event: KeyboardEvent) => {
    if (!isOpen) {
      return;
    }
    if (event.key === "Escape") {
      closeToButton();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const options = readOptions();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (options.indexOf(document.activeElement as HTMLButtonElement) + step + options.length) % options.length;
      options[nextIndex]?.focus();
    }
  };

  const onLanguageSelected = (nextLanguage: UiLanguage) => {
    closeToButton();
    runWithCrossFade(() => setUiLanguage(nextLanguage));
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={onKeyPressed}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${languageLabel}: ${toNativeLanguageName(uiLanguage)}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        className={buttonClassName}
      >
        <Icon name="globe" strokeWidth={1.5} className="size-7" />
      </button>
      {isOpen && (
        <ul
          role="menu"
          aria-label={languageLabel}
          className="absolute top-full right-0 z-50 mt-2 min-w-36 max-h-[min(24rem,70dvh)] max-w-[calc(100vw-1.5rem)] animate-fade overflow-y-auto rounded-input border border-border bg-surface p-1 shadow-float"
        >
          {UI_LANGUAGES.map((language) => {
            const isCurrent = language === uiLanguage;
            return (
              <li key={language} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  lang={toHtmlLang(language)}
                  onClick={() => onLanguageSelected(language)}
                  className={joinClassNames(
                    "flex h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-control px-3 text-sm font-semibold hover:bg-surface-muted",
                    isCurrent ? "text-brand" : "text-text",
                  )}
                >
                  {/* 각 언어 이름은 그 언어로 */}
                  <span className="min-w-0 truncate">{toNativeLanguageName(language)}</span>
                  <Icon name="check" className={joinClassNames("size-4", !isCurrent && "invisible")} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
