"use client";

import { useState } from "react";
import { markPlaceMentionMismatch } from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type { MismatchMarkedPlace } from "@/api/seoulitApiTypes";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Modal } from "@/design/components/Modal";
import { toDashboardErrorText } from "./dashboardLabels";
import { EvidenceVideoItem } from "./EvidenceVideoItem";

// 패널에 필요한 장소 정보 (순위표 행, 오매칭으로 빠진 곳 모두 이 모양을 가짐)
export type EvidencePlace = MismatchMarkedPlace;

interface EvidenceVideosDrawerProps {
  isOpen: boolean;
  // 닫히는 움직임 동안에도 내용이 남도록 마지막으로 고른 장소를 유지
  place: EvidencePlace | null;
  // hasMismatchChanged: 오매칭 표시가 바뀌었으면 true (집계 다시 불러오기용)
  onCloseRequested: (hasMismatchChanged: boolean) => void;
}

/** 근거 영상 패널: 영상별 근거와 오매칭 표시(확인 후)·해제 (표시된 건도 목록에 남아 다시 해제 가능) */
export function EvidenceVideosDrawer({
  isOpen,
  place,
  onCloseRequested,
}: EvidenceVideosDrawerProps) {
  // 이 패널에서 바꾼 오매칭 표시: 언급 ID > 표시 여부 (없으면 서버 값)
  const [isMismatchByChangedMentionId, setIsMismatchByChangedMentionId] =
    useState<Record<number, boolean>>({});
  const [pendingMentionId, setPendingMentionId] = useState<number | null>(null);
  // 오매칭 표시 확인을 기다리는 언급 ID
  const [mentionIdToConfirm, setMentionIdToConfirm] = useState<number | null>(
    null,
  );
  const [errorText, setErrorText] = useState<string | null>(null);
  const hasMismatchChanged =
    Object.keys(isMismatchByChangedMentionId).length > 0;
  // 대조된 근거가 있는 장소에서만 "이 영상에서는 자동 대조 안 됨"을 구분해 표시
  const hasMatchedEvidence = (place?.evidenceVideos ?? []).some(
    (evidenceVideo) => evidenceVideo.isMatchedInVideo === true,
  );

  const changeMismatch = async (placeMentionId: number, isMismatch: boolean) => {
    setPendingMentionId(placeMentionId);
    setErrorText(null);
    try {
      await markPlaceMentionMismatch(placeMentionId, isMismatch);
      setIsMismatchByChangedMentionId((previousChanges) => ({
        ...previousChanges,
        [placeMentionId]: isMismatch,
      }));
    } catch (caughtError) {
      setErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    } finally {
      setPendingMentionId(null);
    }
  };

  // 표시는 점수에서 빠지므로 한 번 확인, 해제는 바로
  const onMismatchToggleRequested = (
    placeMentionId: number,
    isMismatch: boolean,
  ) => {
    if (isMismatch) {
      setMentionIdToConfirm(placeMentionId);
    } else {
      void changeMismatch(placeMentionId, false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        placement="side"
        title={place?.displayName ?? ""}
        description="이 순위의 근거가 된 영상과 근거 구절입니다. 잘못 이어진 영상은 오매칭으로 표시하면 점수에서 빠지고, 여기서 다시 해제할 수 있습니다."
        closeLabel="닫기"
        onCloseRequested={() => onCloseRequested(hasMismatchChanged)}
      >
        {errorText !== null && (
          <div className="mb-2">
            <InlineStatus tone="danger">{errorText}</InlineStatus>
          </div>
        )}
        <ul className="flex flex-col border-t border-border-strong">
          {(place?.evidenceVideos ?? []).map((evidenceVideo) => (
            <EvidenceVideoItem
              key={evidenceVideo.placeMentionId}
              evidenceVideo={evidenceVideo}
              isMarkedMismatch={
                isMismatchByChangedMentionId[evidenceVideo.placeMentionId] ??
                evidenceVideo.isMarkedMismatch
              }
              isUnmatchedInThisVideo={
                hasMatchedEvidence && evidenceVideo.isMatchedInVideo === false
              }
              isPending={pendingMentionId === evidenceVideo.placeMentionId}
              isDisabled={pendingMentionId !== null}
              onMismatchToggleRequested={(isMismatch) =>
                onMismatchToggleRequested(
                  evidenceVideo.placeMentionId,
                  isMismatch,
                )
              }
            />
          ))}
        </ul>
      </Modal>
      <ConfirmDialog
        isOpen={mentionIdToConfirm !== null}
        title="오매칭으로 표시할까요?"
        description="이 영상은 이 장소의 관심점수와 영상 수에서 빠집니다. 이 패널에서 언제든 다시 해제할 수 있습니다."
        confirmLabel="오매칭 표시"
        cancelLabel="취소"
        onConfirmed={() => {
          if (mentionIdToConfirm !== null) {
            void changeMismatch(mentionIdToConfirm, true);
          }
          setMentionIdToConfirm(null);
        }}
        onCancelled={() => setMentionIdToConfirm(null)}
      />
    </>
  );
}
