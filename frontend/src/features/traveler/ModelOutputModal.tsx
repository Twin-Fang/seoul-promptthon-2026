"use client";

import { useState } from "react";
import type { RawModelOutputs } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";
import { JsonViewer } from "@/design/components/JsonViewer";
import { Modal } from "@/design/components/Modal";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface ModelOutputModalProps {
  rawModelOutputs: RawModelOutputs;
  messages: TravelerMessages;
}

/** AI가 낸 JSON 보기: 알약 버튼 > 모달에 추출·판정 출력 2개 (복사 가능) */
export function ModelOutputModal({
  rawModelOutputs,
  messages,
}: ModelOutputModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const outputSections = [
    { label: messages.extractionOutputLabel, jsonValue: rawModelOutputs.extraction },
    {
      label: messages.matchJudgementOutputLabel,
      jsonValue: rawModelOutputs.matchJudgement,
    },
  ].filter((outputSection) => outputSection.jsonValue !== undefined);

  if (outputSections.length === 0) {
    return null;
  }

  return (
    <>
      <Button variant="outline" size="small" onClick={() => setIsOpen(true)}>
        {messages.modelOutputButton}
      </Button>
      <Modal
        isOpen={isOpen}
        placement="side"
        title={messages.modelOutputTitle}
        description={messages.modelOutputDescription}
        closeLabel={messages.closeLabel}
        onCloseRequested={() => setIsOpen(false)}
      >
        <div className="flex flex-col gap-6">
          {outputSections.map((outputSection) => (
            <JsonViewer
              key={outputSection.label}
              jsonValue={outputSection.jsonValue}
              viewerLabel={outputSection.label}
              copyLabel={messages.copyLabel}
              copiedLabel={messages.copiedLabel}
            />
          ))}
        </div>
      </Modal>
    </>
  );
}
