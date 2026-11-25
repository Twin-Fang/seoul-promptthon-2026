"use client";

import type { ReactNode } from "react";
import { copyTextToClipboard } from "@/core/copyTextToClipboard";
import { useTransientFlag } from "@/core/useTransientFlag";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { Icon } from "./Icon";

// 복사 완료 표시를 유지하는 시간 (2초)
export const COPIED_FEEDBACK_MILLISECONDS = 2000;

interface CopyButtonProps {
  // 누를 때 복사할 글자를 만듦 (주소처럼 브라우저 값이 필요한 경우 포함)
  getTextToCopy: () => string;
  label: ReactNode;
  copiedLabel: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** 복사 버튼: 누르면 복사하고 잠시 완료 문구로 바뀜 */
export function CopyButton({
  getTextToCopy,
  label,
  copiedLabel,
  variant = "outline",
  size = "small",
}: CopyButtonProps) {
  const [isCopied, setIsCopied] = useTransientFlag(COPIED_FEEDBACK_MILLISECONDS);

  return (
    <>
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
        {isCopied ? copiedLabel : label}
      </Button>
      {/* 완료 알림은 버튼 밖 (버튼 이름은 항상 보이는 글자) */}
      <span role="status" className="sr-only">
        {isCopied ? copiedLabel : ""}
      </span>
    </>
  );
}
