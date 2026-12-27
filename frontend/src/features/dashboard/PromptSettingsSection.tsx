"use client";

import { useCallback, useState } from "react";
import { fetchPromptSettings } from "@/api/seoulitAdminApiClient";
import type { PromptSetting } from "@/api/seoulitApiTypes";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { Collapsible } from "@/design/components/Collapsible";
import { EmptyState } from "@/design/components/EmptyState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { DashboardSection } from "./DashboardSection";
import { PromptEditModal } from "./PromptEditModal";
import { PromptHistoryModal } from "./PromptHistoryModal";
import { formatPromptTimestamp, splitPromptDescription } from "./promptSettingRules";
import { PromptText } from "./PromptText";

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
