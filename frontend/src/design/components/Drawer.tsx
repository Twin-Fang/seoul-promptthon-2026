"use client";

import { useEffect, type ReactNode } from "react";
import { Button } from "./Button";

interface DrawerProps {
  isOpen: boolean;
  title: string;
  description?: string;
  closeLabel: string;
  onCloseRequested: () => void;
  children: ReactNode;
}

/** 서랍: 오른쪽에서 열리는 상세 패널 (가림막 클릭·Esc 로 닫힘) */
export function Drawer({
  isOpen,
  title,
  description,
  closeLabel,
  onCloseRequested,
  children,
}: DrawerProps) {
  // Esc 닫기, 열린 동안 바탕 스크롤 잠금
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        onCloseRequested();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onCloseRequested]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onCloseRequested}
        className="absolute inset-0 cursor-default bg-overlay"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full max-w-xl animate-drawer-in flex-col bg-surface shadow-overlay"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-text">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-text-muted">{description}</p>
            )}
          </div>
          <Button variant="ghost" size="small" onClick={onCloseRequested}>
            {closeLabel}
          </Button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}
