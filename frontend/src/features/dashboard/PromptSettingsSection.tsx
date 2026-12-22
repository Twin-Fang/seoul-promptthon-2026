"use client";

import { useCallback, useState } from "react";
import {
  fetchPromptSettingHistory,
  fetchPromptSettings,
  updatePromptSetting,
} from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type { PromptSetting } from "@/api/seoulitApiTypes";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { Collapsible } from "@/design/components/Collapsible";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { EmptyState } from "@/design/components/EmptyState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Modal } from "@/design/components/Modal";
import { SkeletonBlock } from "@/design/components/Skeleton";
import { TextArea } from "@/design/components/TextArea";
import { TextInput } from "@/design/components/TextInput";
import { toDashboardErrorText } from "./dashboardLabels";
import { DashboardSection } from "./DashboardSection";
import {
  formatPromptTimestamp,
  PROMPT_VALUE_MAXIMUM_LENGTH,
  splitPromptDescription,
  toHistoryValueText,
  toPromptDraftStatus,
} from "./promptSettingRules";

const numberFormat = new Intl.NumberFormat("ko-KR");

/**
 * AI 판정 프롬프트 구역: 목록, 편집, 기본값 복귀, 변경 이력
 * 값과 이력은 데이터 서버가 저장, 화면은 백엔드 관리자 API만 부름 (데이터 서버 토큰은 브라우저에 없음)
 */
export function PromptSettingsSection() {
  const settingsResource = useRemoteResource(fetchPromptSettings);
  // 닫히는 움직임 동안에도 내용이 남도록 마지막으로 고른 항목을 유지
  const [editingSetting, setEditingSetting] = useState<PromptSetting | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [historySetting, setHistorySetting] = useState<PromptSetting | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  // 모달을 열 때마다 입력·이력 상태를 새로 시작
  const [editOpenCount, setEditOpenCount] = useState(0);
  const [historyOpenCount, setHistoryOpenCount] = useState(0);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const reloadSettings = settingsResource.reload;

  const onEditRequested = (setting: PromptSetting) => {
    setSavedMessage(null);
    setEditingSetting(setting);
    setIsEditOpen(true);
    setEditOpenCount((previousCount) => previousCount + 1);
  };

  const onHistoryRequested = (setting: PromptSetting) => {
    setHistorySetting(setting);
    setIsHistoryOpen(true);
    setHistoryOpenCount((previousCount) => previousCount + 1);
  };

  const onSaved = useCallback(
    (savedSetting: PromptSetting) => {
      setIsEditOpen(false);
      const { title } = splitPromptDescription(savedSetting.description);
      setSavedMessage(
        savedSetting.isOverridden
          ? `${title}을 저장했습니다. 다음 판정부터 새 값을 씁니다.`
          : `${title}을 기본값으로 되돌렸습니다.`,
      );
      reloadSettings();
    },
    [reloadSettings],
  );

  return (
    <>
      <DashboardSection
        sectionId="prompts"
        title="AI 판정 프롬프트"
        description="데이터 서버가 장소와 콘텐츠를 판정할 때 쓰는 지시문입니다. 저장하면 배포 없이 다음 판정부터 적용되고, 바꾼 기록이 남습니다."
        resource={settingsResource}
        isOptionalFeature
      >
        {(settingList) => (
          <div className="flex flex-col gap-4">
            {savedMessage !== null && (
              <InlineStatus tone="success" isMuted>
                {savedMessage}
              </InlineStatus>
            )}
            {settingList.settings.length === 0 ? (
              <EmptyState
                title="바꿀 수 있는 프롬프트가 없습니다"
                description="데이터 서버가 설정 항목을 돌려주지 않았습니다."
              />
            ) : (
              <ul className="flex flex-col border-t border-border-strong">
                {settingList.settings.map((setting) => (
                  <PromptSettingRow
                    key={setting.key}
                    setting={setting}
                    onEditRequested={() => onEditRequested(setting)}
                    onHistoryRequested={() => onHistoryRequested(setting)}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </DashboardSection>

      {editingSetting !== null && (
        <PromptEditModal
          key={editOpenCount}
          isOpen={isEditOpen}
          setting={editingSetting}
          onCloseRequested={() => setIsEditOpen(false)}
          onSaved={onSaved}
        />
      )}
      {historySetting !== null && (
        <PromptHistoryModal
          key={historyOpenCount}
          isOpen={isHistoryOpen}
          setting={historySetting}
          onCloseRequested={() => setIsHistoryOpen(false)}
        />
      )}
    </>
  );
}

function PromptSettingRow({
  setting,
  onEditRequested,
  onHistoryRequested,
}: {
  setting: PromptSetting;
  onEditRequested: () => void;
  onHistoryRequested: () => void;
}) {
  const { title, note } = splitPromptDescription(setting.description);
  return (
    <li className="flex flex-col gap-3 border-b border-border py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-text">{title}</h3>
            {setting.isOverridden ? (
              <Badge tone="orange">변경됨</Badge>
            ) : (
              <Badge tone="neutral">기본값</Badge>
            )}
          </div>
          <code className="font-mono text-xs break-all text-text-muted">
            {setting.key}
          </code>
          {note !== null && (
            <p className="text-sm text-text-muted">코드가 따로 붙임 · {note}</p>
          )}
          {setting.isOverridden && (
            <p className="text-sm text-text-muted">
              마지막 수정 {formatPromptTimestamp(setting.updatedAt)} (서울 시간)
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" size="small" onClick={onHistoryRequested}>
            변경 이력
          </Button>
          <Button variant="outline" size="small" onClick={onEditRequested}>
            편집
          </Button>
        </div>
      </div>
      <Collapsible
        summary={`지금 값 보기 · ${numberFormat.format(setting.value.length)}자`}
        openSummary="지금 값 접기"
        summaryClassName="text-sm font-semibold text-text-muted"
      >
        <PromptText text={setting.value} />
      </Collapsible>
    </li>
  );
}

function PromptText({ text }: { text: string }) {
  return (
    <pre className="mt-2 max-h-80 overflow-auto rounded-panel border border-border bg-surface-muted p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-text">
      {text}
    </pre>
  );
}

function PromptEditModal({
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

function PromptHistoryModal({
  isOpen,
  setting,
  onCloseRequested,
}: {
  isOpen: boolean;
  setting: PromptSetting;
  onCloseRequested: () => void;
}) {
  const settingKey = setting.key;
  const fetchHistory = useCallback(
    () => fetchPromptSettingHistory(settingKey),
    [settingKey],
  );
  const historyResource = useRemoteResource(fetchHistory);
  const { title } = splitPromptDescription(setting.description);

  return (
    <Modal
      isOpen={isOpen}
      placement="side"
      title={`${title} 변경 이력`}
      description="최근 20건, 최신 순. 시각은 서울 시간입니다."
      closeLabel="닫기"
      onCloseRequested={onCloseRequested}
    >
      {historyResource.data === null && historyResource.error === null && (
        <SkeletonBlock label="변경 이력 불러오는 중" />
      )}
      {historyResource.error !== null && (
        <InlineStatus
          tone="danger"
          action={
            <Button variant="outline" size="small" onClick={historyResource.reload}>
              다시 시도
            </Button>
          }
        >
          불러오지 못했습니다 · {toDashboardErrorText(historyResource.error)}
        </InlineStatus>
      )}
      {historyResource.data !== null &&
        (historyResource.data.items.length === 0 ? (
          <EmptyState
            title="아직 바꾼 기록이 없습니다"
            description="지금은 코드 기본값을 쓰고 있습니다."
          />
        ) : (
          <ol className="flex flex-col border-t border-border-strong">
            {historyResource.data.items.map((change, changeIndex) => (
              <li
                key={`${change.changedAt}-${changeIndex}`}
                className="flex flex-col gap-2 border-b border-border py-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-text">
                    {formatPromptTimestamp(change.changedAt)}
                  </span>
                  <span className="text-sm text-text-muted">{change.changedBy}</span>
                  {change.newValue === null && <Badge tone="neutral">기본값으로 복귀</Badge>}
                </div>
                <p className="text-sm text-text">
                  {change.reason ?? <span className="text-text-muted">이유 없음</span>}
                </p>
                <Collapsible summary="바뀐 값 보기" openSummary="바뀐 값 접기">
                  <div className="flex flex-col gap-2 pt-2">
                    <span className="label-caps">이전</span>
                    <PromptText text={toHistoryValueText(change.oldValue)} />
                    <span className="label-caps">이후</span>
                    <PromptText text={toHistoryValueText(change.newValue)} />
                  </div>
                </Collapsible>
              </li>
            ))}
          </ol>
        ))}
    </Modal>
  );
}
