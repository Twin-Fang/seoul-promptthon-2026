"use client";

import { useCallback } from "react";
import { fetchPromptSettingHistory } from "@/api/seoulitAdminApiClient";
import type { PromptSetting } from "@/api/seoulitApiTypes";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { Collapsible } from "@/design/components/Collapsible";
import { EmptyState } from "@/design/components/EmptyState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Modal } from "@/design/components/Modal";
import { SkeletonBlock } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "./dashboardLabels";
import { formatPromptTimestamp, splitPromptDescription, toHistoryValueText } from "./promptSettingRules";
import { PromptText } from "./PromptText";

/**
 * 프롬프트 변경 이력 (옆 패널): 최신 순 20건, 바꾼 사람·이유·이전/이후 값
 */
export function PromptHistoryModal({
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
