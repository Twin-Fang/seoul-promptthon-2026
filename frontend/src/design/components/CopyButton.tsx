"use client";

import { useEffect, useState, type ReactNode } from "react";
import { copyTextToClipboard } from "@/core/copyTextToClipboard";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { Icon } from "./Icon";

// 복사 완료 표시를 유지하는 시간 (밀리초)
const COPIED_FEEDBACK_MILLISECONDS = 1800;

interface CopyButtonProps {
  // 누를 때 복사할 글자를 만듦 (주소처럼 브라우저 값이 필요한 경우 포함)
  getTextToCopy: () => string;
  label: ReactNode;
  copiedLabel: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** 복사 알약: 누르면 복사하고 잠시 완료 문구로 바뀜 */
export function CopyButton({
  getTextToCopy,
  label,
  copiedLabel,
  variant = "outline",
  size = "small",
}: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timerId = window.setTimeout(
      () => setIsCopied(false),
      COPIED_FEEDBACK_MILLISECONDS,
    );
    return () => window.clearTimeout(timerId);
  }, [isCopied]);

  return (
    <Button
      variant={variant}
      size={size}
      onClick={async (clickEvent) => {
        // 눌리는 행 안에 있어도 행 선택으로 번지지 않게
        clickEvent.stopPropagation();
        setIsCopied(await copyTextToClipboard(getTextToCopy()));
      }}
    >
      <Icon name={isCopied ? "check" : "copy"} />
      <span role="status">{isCopied ? copiedLabel : label}</span>
    </Button>
  );
}
