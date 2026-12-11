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
  // large: 선택지가 많은 입력 창 (가운데 배치, 폭 818)
  // place: 장소 상세 창 (폭 744, 머리 줄 없이 본문이 사진부터 시작, 행동 줄은 본문 위에 떠 있음)
  size?: "default" | "large" | "place";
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
  center: "max-h-[92dvh] w-full rounded-t-sheet shadow-float sm:rounded-card",
  side: "max-h-[85dvh] w-full rounded-t-sheet shadow-float sm:h-full sm:max-h-none sm:max-w-sheet sm:rounded-none",
};

const centerMaxWidthClassNameBySize = {
  default: "sm:max-w-dialog",
  large: "sm:max-w-form",
  place: "sm:max-w-place",
} as const;

/** 모달(크게 둥근 흰 판): 가림막 페이드, 패널 등장·퇴장 움직임, 초점 가두기, Esc·가림막 닫기, 바탕 스크롤 잠금 */
export function Modal({
  isOpen,
  title,
  description,
  closeLabel,
  placement = "center",
  size = "default",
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

  const isPlaceSize = size === "place";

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
        className="seoulit-modal-backdrop absolute inset-0 cursor-default bg-overlay backdrop-blur-sm"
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
          placement === "center" && centerMaxWidthClassNameBySize[size],
          isPlaceSize && "overflow-hidden",
        )}
      >
        {!isPlaceSize && (
        <header className="mx-6 flex items-start justify-between gap-4 pt-8 pb-2 sm:mx-10">
          <div className="min-w-0">
            <h2
              className={joinClassNames(
                "font-display break-words text-text",
                size === "large" ? "text-[1.5rem] leading-tight font-semibold" : "text-title",
              )}
            >
              {title}
            </h2>
            {description && (
              <p className={joinClassNames("mt-2 text-text-muted", size === "large" ? "text-base sm:text-[1.25rem]" : "text-sm")}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={onCloseRequested}
            className="flex size-[1.875rem] shrink-0 items-center justify-center rounded-full bg-border text-text-muted transition-[color,transform] duration-(--seoulit-duration-fast) ease-spring hover:text-text active:scale-[0.98]"
          >
            <Icon name="close" className="size-4" />
          </button>
        </header>
        )}
        <div
          className={joinClassNames(
            "min-h-0 flex-1 overflow-y-auto",
            // place: 안쪽 여백은 본문이 정함
            !isPlaceSize && "px-6 pt-5 sm:px-10",
            size === "default" && "pb-6",
          )}
        >
          {children}
        </div>
        {/* large 입력 창은 구분선 없이 본문에 이어짐 */}
        {footer && (
          <footer
            className={joinClassNames(
              "flex flex-wrap justify-end gap-2 px-6 sm:px-10",
              size === "large" && "pt-4 pb-6 sm:pb-10",
              size === "default" && "border-t border-border py-5",
              // 본문이 아래로 비쳐 지나가도록 위로 옅어지는 면
              isPlaceSize && "absolute inset-x-0 bottom-0 bg-linear-to-t from-surface via-surface to-transparent pt-8 pb-6 sm:pb-10",
            )}
          >
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}
