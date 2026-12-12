"use client";

import { useState } from "react";
import type { AccuracyRunResult } from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatDuration,
  formatPercent,
  formatSeoulDateTime,
} from "@/core/seoulitFormatters";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { MetricCard } from "@/design/components/MetricCard";
import { AccuracyMetricsChart } from "./charts/OperationsCharts";
import { EvaluationCaseModal } from "./EvaluationCaseModal";
import { toEvaluationSetText } from "./evaluationLabels";

interface EvaluationAccuracyBodyProps {
  // 실행한 적이 없으면 null
  accuracy: AccuracyRunResult | null;
}

/** 비율 표시 (분모가 0이라 값이 없으면 "-") */
function formatRate(rate: number | null): string {
  return rate === null ? "-" : formatPercent(rate);
}

/** 정확도 평가: 평가 세트 설명·실행 시각·모델 한 줄 > 지표 카드 > 캡션별 결과 모달 */
export function EvaluationAccuracyBody({ accuracy }: EvaluationAccuracyBodyProps) {
  const [isCaseModalOpen, setIsCaseModalOpen] = useState(false);

  if (accuracy === null) {
    return (
      <div className="flex flex-col gap-2">
        <p className="label-caps">정확도 평가</p>
        <InlineStatus tone="info" isMuted>
          아직 실행한 적이 없습니다
        </InlineStatus>
      </div>
    );
  }
  const { metrics } = accuracy;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label-caps">정확도 평가</p>
        <Button variant="outline" onClick={() => setIsCaseModalOpen(true)}>
          캡션별 결과 보기
        </Button>
      </div>
      <p className="text-sm text-text-muted">
        평가 세트: {toEvaluationSetText(accuracy.caseCount)} · 실행{" "}
        {formatSeoulDateTime(accuracy.finishedAt)} · 모델 {accuracy.model} ·{" "}
        {formatDuration(accuracy.elapsedMilliseconds)} · Claude 호출{" "}
        {formatCount(accuracy.llmCallCount)}회
      </p>
      {accuracy.failedCaseCount > 0 && (
        <InlineStatus tone="warning">
          엔진 호출이 실패한 캡션 {accuracy.failedCaseCount}건은 정답을 모두
          놓친 것으로 채점했습니다.
        </InlineStatus>
      )}
      <AccuracyMetricsChart metrics={metrics} />
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <MetricCard
          label="추출 정밀도"
          value={formatRate(metrics.extractionPrecision)}
          hint={`뽑은 ${formatCount(metrics.extractedPlaceCount)}곳 중 ${formatCount(metrics.correctlyExtractedPlaceCount)}곳이 정답`}
        />
        <MetricCard
          label="추출 재현율"
          value={formatRate(metrics.extractionRecall)}
          hint={`정답 ${formatCount(metrics.expectedPlaceCount)}곳 중 ${formatCount(metrics.correctlyExtractedPlaceCount)}곳 추출`}
        />
        <MetricCard
          label="공식 정보 대조 정확도"
          value={formatRate(metrics.matchingPrecision)}
          hint={`공식 정보와 대조한 ${formatCount(metrics.correctMatchCount + metrics.falseMatchCount)}곳 중 ${formatCount(metrics.correctMatchCount)}곳이 정답 항목`}
        />
        <MetricCard
          label="공식 정보 대조 재현율"
          value={formatRate(metrics.matchingRecall)}
          hint={`공식 항목이 있는 ${formatCount(metrics.expectedOfficialPlaceCount)}곳 중 ${formatCount(metrics.correctMatchCount)}곳 공식 정보 대조`}
        />
        <MetricCard
          label="오대조 수"
          value={metrics.falseMatchCount}
          hint={`공식 데이터에 없는 곳 ${formatCount(metrics.correctUnverifiedCount + metrics.falseMatchCount - metrics.wrongMatchCount)}곳 중 ${formatCount(metrics.correctUnverifiedCount)}곳을 미확인으로 둠`}
        />
      </div>
      <EvaluationCaseModal
        isOpen={isCaseModalOpen}
        cases={accuracy.cases}
        onCloseRequested={() => setIsCaseModalOpen(false)}
      />
    </div>
  );
}
