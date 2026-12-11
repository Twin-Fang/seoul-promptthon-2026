"use client";

import { useState } from "react";
import { copyTextToClipboard } from "@/core/copyTextToClipboard";
import { toSharedResultPath } from "@/core/routes";
import { useTransientFlag } from "@/core/useTransientFlag";
import { Button } from "@/design/components/Button";
import {
  COPIED_FEEDBACK_MILLISECONDS,
  CopyButton,
} from "@/design/components/CopyButton";
import { Icon } from "@/design/components/Icon";
import { Modal } from "@/design/components/Modal";
import { PlaceStamp } from "@/design/components/PlaceStamp";
import { QrCode } from "@/design/components/QrCode";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface ShareActionsProps {
  shareId: string;
  // 공유 제목에 넣을 장소 이름
  placeNames: string[];
  messages: TravelerMessages;
}

/** 공유 주소: 현재 사이트 + /r/{shareId} */
function toShareUrl(shareId: string): string {
  return `${window.location.origin}${toSharedResultPath(shareId)}`;
}

/** 공유 조작: 공유 버튼(기기 공유 시트, 없으면 링크 복사) + QR 코드 모달(서비스 도장 + QR) */
export function ShareActions({ shareId, placeNames, messages }: ShareActionsProps) {
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  // 복사 완료 문구는 2초 뒤 원래 이름으로
  const [isLinkCopied, setIsLinkCopied] = useTransientFlag(
    COPIED_FEEDBACK_MILLISECONDS,
  );

  const onSharePressed = async () => {
    const shareUrl = toShareUrl(shareId);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: messages.formatShareTitle(placeNames),
          url: shareUrl,
        });
        return;
      } catch (caughtError) {
        // 사용자가 공유 시트를 닫은 경우는 그대로 끝냄
        if (caughtError instanceof DOMException && caughtError.name === "AbortError") {
          return;
        }
      }
    }
    setIsLinkCopied(await copyTextToClipboard(shareUrl));
  };

  return (
    <>
      <Button variant="dark" size="small" onClick={onSharePressed}>
        <Icon name={isLinkCopied ? "check" : "share"} />
        {isLinkCopied ? messages.linkCopiedLabel : messages.shareButton}
      </Button>
      {/* 완료 알림은 버튼 밖 (버튼 이름은 항상 보이는 글자) */}
      <span role="status" className="sr-only">
        {isLinkCopied ? messages.linkCopiedLabel : ""}
      </span>
      <Button
        variant="outline"
        size="small"
        onClick={() => setIsQrModalOpen(true)}
      >
        <Icon name="qr" />
        {messages.shareQrButton}
      </Button>
      <Modal
        isOpen={isQrModalOpen}
        title={messages.shareModalTitle}
        description={messages.shareModalDescription}
        closeLabel={messages.closeLabel}
        onCloseRequested={() => setIsQrModalOpen(false)}
      >
        {isQrModalOpen && (
          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
              <QrCode
                content={toShareUrl(shareId)}
                codeLabel={messages.qrCodeLabel}
                className="size-52"
              />
              <PlaceStamp
                tone="brand"
                topLabel="SEOULIT"
                name={placeNames[0] ?? messages.stampFallbackTopLabel}
                statusText={messages.formatPlaceCount(placeNames.length)}
                rotationDegrees={7}
                isPressed
                pressOrder={2}
              />
            </div>
            <p className="font-mono text-xs break-all text-text-muted">
              {toShareUrl(shareId)}
            </p>
            <CopyButton
              getTextToCopy={() => toShareUrl(shareId)}
              label={messages.copyLinkLabel}
              copiedLabel={messages.linkCopiedLabel}
              size="medium"
            />
          </div>
        )}
      </Modal>
    </>
  );
}
