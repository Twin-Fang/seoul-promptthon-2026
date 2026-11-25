"use client";

import { useState } from "react";
import { markPlaceMentionMismatch } from "@/api/seoulitApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type { MismatchMarkedPlace } from "@/api/seoulitApiTypes";
import { Drawer } from "@/design/components/Drawer";
import { InlineStatus } from "@/design/components/InlineStatus";
import { toDashboardErrorText } from "./dashboardLabels";
import { EvidenceVideoItem } from "./EvidenceVideoItem";

// 서랍에 필요한 장소 정보 (순위표 행, 오매칭으로 빠진 곳 모두 이 모양을 가짐)
export type EvidencePlace = MismatchMarkedPlace;

interface EvidenceVideosDrawerProps {
  // null 이면 닫힘
  place: EvidencePlace | null;
  // hasMismatchChanged: 오매칭 표시가 바뀌었으면 true (집계 다시 불러오기용)
  onCloseRequested: (hasMismatchChanged: boolean) => void;
}

/** 근거 영상 서랍: 영상별 근거와 오매칭 표시·해제 (표시된 건도 목록에 남아 다시 해제 가능) */
export function EvidenceVideosDrawer({
  place,
  onCloseRequested,
}: EvidenceVideosDrawerProps) {
  // 이 서랍에서 바꾼 오매칭 표시: 언급 ID > 표시 여부 (없으면 서버 값)
  const [isMismatchByChangedMentionId, setIsMismatchByChangedMentionId] =
    useState<Record<number, boolean>>({});
  const [pendingMentionId, setPendingMentionId] = useState<number | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const hasMismatchChanged =
    Object.keys(isMismatchByChangedMentionId).length > 0;

  const onMismatchToggleRequested = async (
    placeMentionId: number,
    isMismatch: boolean,
  ) => {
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

  return (
    <Drawer
      isOpen={place !== null}
      title={place?.displayName ?? ""}
      description="이 순위의 근거가 된 영상과 근거 구절입니다. 잘못 이어진 영상은 오매칭으로 표시하면 점수에서 빠지고, 여기서 다시 해제할 수 있습니다."
      closeLabel="닫기"
      onCloseRequested={() => onCloseRequested(hasMismatchChanged)}
    >
      {errorText !== null && (
        <div className="mb-4">
          <InlineStatus tone="danger">{errorText}</InlineStatus>
        </div>
      )}
      <ul className="flex flex-col gap-4">
        {(place?.evidenceVideos ?? []).map((evidenceVideo) => (
          <EvidenceVideoItem
            key={evidenceVideo.placeMentionId}
            evidenceVideo={evidenceVideo}
            isMarkedMismatch={
              isMismatchByChangedMentionId[evidenceVideo.placeMentionId] ??
              evidenceVideo.isMarkedMismatch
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
    </Drawer>
  );
}
