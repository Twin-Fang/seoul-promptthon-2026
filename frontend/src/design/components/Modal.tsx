"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { joinClassNames } from "../joinClassNames";
import { Icon } from "./Icon";

// center 가운데 대화상자, side 오른쪽 패널 (좁은 화면에서는 둘 다 아래 시트)
export type ModalPlacement = "center" | "side";

interface ModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  closeLabel: string;
  placement?: ModalPlacement;
  // true: 다른 모달 위에 뜨는 층 (확인 대화상자, 가림막이 아래 모달까지 덮음)
  isRaised?: boolean;
  onCloseRequested: () => void;
  // 아래 고정 행동 줄 (확인·취소 등)
  footer?: ReactNode;
  children: ReactNode;
}

// 열린 모달 순서 (맨 위 모달만 키 입력 처리: 모달 위 확인 대화상자)
const openModalKeys: object[] = [];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const panelClassNameByPlacement: Record<ModalPlacement, string> = {
  center:
    "max-h-[85dvh] w-full border-t border-text sm:max-w-dialog sm:rounded-sheet sm:border",
  side: "max-h-[85dvh] w-full border-t border-text sm:h-full sm:max-h-none sm:max-w-sheet sm:border-t-0 sm:border-l",
};

/** 모달(잉크 1px 선, 그림자 없음, 머리 아래 절취선): 가림막 페이드, 패널 등장·퇴장 움직임, 초점 가두기, Esc·가림막 닫기, 바탕 스크롤 잠금 */
export function Modal({
  isOpen,
  title,
  description,
  closeLabel,
  placement = "center",
  isRaised = false,
  onCloseRequested,
  footer,
  children,
}: ModalProps) {
  // 닫힌 뒤에도 퇴장 움직임이 끝날 때까지 그림
  const [isRendered, setIsRendered] = useState(isOpen);
  if (isOpen && !isRendered) {
    setIsRendered(true);
  }
  const panelRef = useRef<HTMLElement>(null);

  // 열릴 때 패널로 초점 이동, 닫히면 원래 자리로 (바탕 스크롤 잠금 포함)
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const previouslyFocusedElement = document.activeElement;
    panelRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previouslyFocusedElement instanceof HTMLElement) {
        previouslyFocusedElement.focus();
      }
    };
  }, [isOpen]);

  // Esc 닫기, Tab 은 패널 안에서만 순환
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const modalKey = {};
    openModalKeys.push(modalKey);
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (openModalKeys[openModalKeys.length - 1] !== modalKey) {
        return;
      }
      if (keyboardEvent.key === "Escape") {
        onCloseRequested();
        return;
      }
      const panel = panelRef.current;
      if (keyboardEvent.key !== "Tab" || panel === null) {
        return;
      }
      const focusableElements = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusableElements.length === 0) {
        keyboardEvent.preventDefault();
        return;
      }
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;
      if (keyboardEvent.shiftKey && (activeElement === firstElement || activeElement === panel)) {
        keyboardEvent.preventDefault();
        lastElement.focus();
      } else if (!keyboardEvent.shiftKey && activeElement === lastElement) {
        keyboardEvent.preventDefault();
        firstElement.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      openModalKeys.splice(openModalKeys.indexOf(modalKey), 1);
    };
  }, [isOpen, onCloseRequested]);

  if (!isRendered || typeof document === "undefined") {
    return null;
  }

  // body 바로 아래에 그림 (움직임이 걸린 카드 안에서는 fixed 가 카드에 갇힘)
  return createPortal(
    <div
      data-state={isOpen ? "open" : "closing"}
      className={joinClassNames(
        "seoulit-modal fixed inset-0 flex items-end justify-center",
        isRaised ? "z-60" : "z-50",
        placement === "center" ? "sm:items-center sm:p-6" : "sm:justify-end",
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={closeLabel}
        onClick={onCloseRequested}
        className="seoulit-modal-backdrop absolute inset-0 cursor-default bg-overlay"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-placement={placement}
        onAnimationEnd={(animationEvent) => {
          // 퇴장 움직임이 끝난 뒤에만 내림 (안쪽 요소의 움직임은 무시)
          if (!isOpen && animationEvent.target === animationEvent.currentTarget) {
            setIsRendered(false);
          }
        }}
        className={joinClassNames(
          "seoulit-modal-panel relative flex flex-col bg-surface outline-none",
          panelClassNameByPlacement[placement],
        )}
      >
        <header className="perforation-bottom mx-6 flex items-start justify-between gap-4 pt-6 pb-4 sm:mx-8">
          <div className="min-w-0">
            <h2 className="font-display text-title break-words text-text">{title}</h2>
            {description && (
              <p className="mt-2 text-sm text-text-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={onCloseRequested}
            className="flex size-9 shrink-0 items-center justify-center rounded-sm text-text transition-[background-color,transform] duration-(--seoulit-duration-fast) ease-spring hover:bg-surface-muted active:scale-[0.98]"
          >
            <Icon name="close" className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6 sm:px-8">
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 px-6 pb-6 sm:px-8">
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}
