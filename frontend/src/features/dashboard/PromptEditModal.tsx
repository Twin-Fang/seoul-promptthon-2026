"use client";

import { useState } from "react";
import { updatePromptSetting } from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type { PromptSetting } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";
import { Collapsible } from "@/design/components/Collapsible";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Modal } from "@/design/components/Modal";
import { TextArea } from "@/design/components/TextArea";
import { TextInput } from "@/design/components/TextInput";
import { toDashboardErrorText } from "./dashboardLabels";
import {
  PROMPT_VALUE_MAXIMUM_LENGTH,
  splitPromptDescription,
  toPromptDraftStatus,
} from "./promptSettingRules";
import { PromptText } from "./PromptText";

const numberFormat = new Intl.NumberFormat("ko-KR");

/**
 * 프롬프트 편집 모달: 값 고치기, 바꾼 이유, 기본값으로 되돌리기 (비운 값을 보내면 데이터 서버가 기본값으로 복귀)
 */
export function PromptEditModal({
  isOpen,
  setting,
  onCloseRequested,
  onSaved,
}: {
  isOpen: boolean;
  setting: PromptSetting;
  onCloseRequested: () => void;
  onSaved: (savedSetting: PromptSetting) => void;
}) {
  const [draftValue, setDraftValue] = useState(setting.value);
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const { title, note } = splitPromptDescription(setting.description);
  const draftStatus = toPromptDraftStatus(setting, draftValue);

  const save = async (value: string) => {
    setIsSaving(true);
    setErrorText(null);
    try {
      onSaved(await updatePromptSetting(setting.key, value, reason));
    } catch (caughtError) {
      setErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        size="large"
        title={`${title} 편집`}
        description={note === null ? undefined : `코드가 따로 붙이는 것: ${note}. 이 부분은 지울 수 없습니다.`}
        closeLabel="닫기"
        onCloseRequested={onCloseRequested}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              disabled={!setting.isOverridden || isSaving}
              onClick={() => setIsResetConfirmOpen(true)}
            >
              기본값으로 되돌리기
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCloseRequested}>
                취소
              </Button>
              <Button
                variant="primary"
                isLoading={isSaving}
                disabled={!draftStatus.hasChanged || draftStatus.isOverLimit}
                onClick={() => void save(draftValue)}
              >
                {draftStatus.willResetToDefault ? "기본값으로 저장" : "저장"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <TextArea
            id={`prompt-value-${setting.key}`}
            label="지시문"
            rows={14}
            value={draftValue}
            onChange={(changeEvent) => setDraftValue(changeEvent.target.value)}
            className="font-mono text-sm"
          />
          <p
            className={
              draftStatus.isOverLimit
                ? "text-sm font-semibold text-accent-text"
                : "text-sm text-text-muted"
            }
          >
            {numberFormat.format(draftStatus.characterCount)} /{" "}
            {numberFormat.format(PROMPT_VALUE_MAXIMUM_LENGTH)}자
            {draftStatus.isOverLimit && " · 글자 수 한도를 넘었습니다"}
            {draftStatus.willResetToDefault && " · 비워 두고 저장하면 기본값으로 돌아갑니다"}
          </p>
          <TextInput
            id={`prompt-reason-${setting.key}`}
            label="바꾼 이유 (선택)"
            maxLength={500}
            value={reason}
            onChange={(changeEvent) => setReason(changeEvent.target.value)}
            placeholder="예: 동네 이름이 겹치는 경우를 더 엄격하게"
          />
          {errorText !== null && (
            <InlineStatus tone="danger">저장하지 못했습니다 · {errorText}</InlineStatus>
          )}
          <Collapsible summary="기본값 보기" openSummary="기본값 접기">
            <PromptText text={setting.defaultValue} />
          </Collapsible>
        </div>
      </Modal>
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        title="기본값으로 되돌릴까요?"
        description="관리자가 바꾼 값을 지우고 코드 기본값을 씁니다. 되돌린 기록은 변경 이력에 남습니다."
        confirmLabel="되돌리기"
        cancelLabel="취소"
        onConfirmed={() => {
          setIsResetConfirmOpen(false);
          void save("");
        }}
        onCancelled={() => setIsResetConfirmOpen(false)}
      />
    </>
  );
}
