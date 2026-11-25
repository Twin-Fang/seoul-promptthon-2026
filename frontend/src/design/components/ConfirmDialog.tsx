"use client";

import { Button } from "./Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirmed: () => void;
  onCancelled: () => void;
}

/** 확인 대화상자: 되돌리기 번거로운 실행 전 한 번 묻기 (브라우저 confirm 대체) */
export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirmed,
  onCancelled,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      isRaised
      title={title}
      closeLabel={cancelLabel}
      onCloseRequested={onCancelled}
      footer={
        <>
          <Button variant="outline" onClick={onCancelled}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirmed}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-base text-text-muted">{description}</p>
    </Modal>
  );
}
