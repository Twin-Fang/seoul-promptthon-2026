"use client";

import { useState } from "react";
import {
  fetchPlaceIndexStatus,
  rebuildPlaceIndex,
} from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type {
  PlaceIndexStatus,
  RetrievalStatistics,
} from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatPercent,
  formatSeoulDateTime,
} from "@/core/seoulitFormatters";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { InlineStatus } from "@/design/components/InlineStatus";
import { MeterBar } from "@/design/components/MeterBar";
import { MetricCard } from "@/design/components/MetricCard";
import { toDashboardErrorText } from "./dashboardLabels";
import { DashboardSection } from "./DashboardSection";

// 색인을 만드는 동안 상태를 다시 확인하는 간격 (3초)
const RUNNING_POLL_INTERVAL_MILLISECONDS = 3000;

interface PlaceIndexSectionProps {
  // 엔진 상태의 검색 방식별 통계 (없으면 생략)
  retrieval: RetrievalStatistics | null | undefined;
}

/** 검색 색인(RAG) 구역: 색인 건수·모델·차원·마지막 색인 시각, 진행 중이면 주기 확인, 다시 만들기(확인 후) */
export function PlaceIndexSection({ retrieval }: PlaceIndexSectionProps) {
  const [isPollingRequested, setIsPollingRequested] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [rebuildErrorText, setRebuildErrorText] = useState<string | null>(null);
  const indexStatusResource = useRemoteResource(fetchPlaceIndexStatus, {
    pollIntervalMilliseconds: isPollingRequested
      ? RUNNING_POLL_INTERVAL_MILLISECONDS
      : null,
  });
  const indexStatus = indexStatusResource.data;
  // 진행 중이면 확인 계속, 끝나면 멈춤
  const isRunning = indexStatus?.isRunning === true;
  if (isRunning !== isPollingRequested && indexStatus !== null) {
    setIsPollingRequested(isRunning);
  }

  const onRebuildConfirmed = async () => {
    setIsConfirmOpen(false);
    setRebuildErrorText(null);
    try {
      await rebuildPlaceIndex();
      setIsPollingRequested(true);
      indexStatusResource.reload();
    } catch (caughtError) {
      setRebuildErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    }
  };

  return (
    <>
      <DashboardSection
        sectionId="engine"
        title="검색 색인 (RAG)"
        description="재단 공식 장소를 의미로 찾기 위한 벡터 색인입니다. 색인이 없으면 키워드 검색만으로 대조합니다."
        resource={indexStatusResource}
        isOptionalFeature
        action={
          <Button
            variant="dark"
            disabled={indexStatus === null || !indexStatus.isEnabled || isRunning}
            isLoading={isRunning}
            onClick={() => setIsConfirmOpen(true)}
          >
            색인 다시 만들기
          </Button>
        }
      >
        {(status) => (
          <PlaceIndexBody
            status={status}
            retrieval={retrieval}
            rebuildErrorText={rebuildErrorText}
          />
        )}
      </DashboardSection>
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="색인을 다시 만들까요?"
        description="재단 공식 장소 전체를 다시 내려받아 색인합니다. 몇 분 걸리며, 만드는 동안에도 분석은 계속할 수 있습니다."
        confirmLabel="다시 만들기"
        cancelLabel="취소"
        onConfirmed={onRebuildConfirmed}
        onCancelled={() => setIsConfirmOpen(false)}
      />
    </>
  );
}

interface PlaceIndexBodyProps {
  status: PlaceIndexStatus;
  retrieval: RetrievalStatistics | null | undefined;
  rebuildErrorText: string | null;
}

/** 색인 본문: 상태 한 줄 > 지표 > 진행 막대 > 검색 방식별 매칭률 */
function PlaceIndexBody({
  status,
  retrieval,
  rebuildErrorText,
}: PlaceIndexBodyProps) {
  const hasExpectedCount =
    status.expectedCount !== null && status.expectedCount > 0;

  return (
    <div className="flex flex-col gap-4">
      {!status.isEnabled && (
        <InlineStatus tone="info" isMuted>
          벡터 검색 연동 전 (키워드 검색만으로 대조 중)
        </InlineStatus>
      )}
      {status.isRunning && (
        <InlineStatus tone="info">
          색인을 만드는 중 · {formatCount(status.indexedCount)}
          {hasExpectedCount && ` / ${formatCount(status.expectedCount)}`}건
        </InlineStatus>
      )}
      {status.isRunning && hasExpectedCount && status.expectedCount !== null && (
        <MeterBar
          fillRatio={status.indexedCount / status.expectedCount}
          label="색인 진행률"
        />
      )}
      {rebuildErrorText !== null && (
        <InlineStatus tone="danger">
          색인을 시작하지 못했습니다 · {rebuildErrorText}
        </InlineStatus>
      )}
      {status.lastErrorMessage && (
        <InlineStatus tone="warning">
          마지막 색인에서 문제가 있었습니다 · {status.lastErrorMessage}
        </InlineStatus>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_2fr_1fr_2fr]">
        <MetricCard
          label="색인된 장소"
          value={status.indexedCount}
          hint={
            hasExpectedCount
              ? `전체 ${formatCount(status.expectedCount)}건 중`
              : undefined
          }
        />
        <MetricCard label="임베딩 모델" value={status.embeddingModel ?? "-"} />
        <MetricCard
          label="벡터 차원"
          value={
            status.vectorDimensions === null
              ? "-"
              : formatCount(status.vectorDimensions)
          }
        />
        <MetricCard
          label="마지막 색인"
          value={
            status.lastIndexedAt === null
              ? "-"
              : formatSeoulDateTime(status.lastIndexedAt)
          }
        />
      </div>

      {retrieval && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <MetricCard
            label="의미 + 키워드 검색 매칭률"
            value={
              retrieval.hybridMatchRate === null
                ? "-"
                : formatPercent(retrieval.hybridMatchRate)
            }
            trailingBadge={<Badge tone="ink">HYBRID</Badge>}
            hint={`누적 · 이 방식으로 분석한 ${formatCount(retrieval.hybridAnalysisCount)}건의 추출 장소 중 대조된 비율`}
          />
          <MetricCard
            label="키워드 검색만 매칭률"
            value={
              retrieval.keywordOnlyMatchRate === null
                ? "-"
                : formatPercent(retrieval.keywordOnlyMatchRate)
            }
            trailingBadge={<Badge tone="outline">KEYWORD</Badge>}
            hint={`누적 · 이 방식으로 분석한 ${formatCount(retrieval.keywordOnlyAnalysisCount)}건의 추출 장소 중 대조된 비율`}
          />
        </div>
      )}
    </div>
  );
}
