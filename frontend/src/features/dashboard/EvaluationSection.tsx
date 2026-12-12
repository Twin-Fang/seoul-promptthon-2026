"use client";

import { useState } from "react";
import { fetchEvaluationStatus, startEvaluation } from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import type { EvaluationKind, EvaluationStatus } from "@/api/seoulitApiTypes";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { InlineStatus } from "@/design/components/InlineStatus";
import { toDashboardErrorText } from "./dashboardLabels";
import { DashboardSection } from "./DashboardSection";
import { EvaluationAccuracyBody } from "./EvaluationAccuracyBody";
import { EvaluationInjectionBody } from "./EvaluationInjectionBody";

// 평가가 도는 동안 상태를 다시 확인하는 간격 (3초)
const RUNNING_POLL_INTERVAL_MILLISECONDS = 3000;

// 실행 전 확인 문구 (Claude 호출 비용이 드는 실행)
const confirmTextByKind: Record<
  EvaluationKind,
  { title: string; description: string; runningName: string }
> = {
  ACCURACY: {
    title: "정확도 평가를 실행할까요?",
    description:
      "평가용 캡션 20건을 실제 엔진으로 처리합니다. Claude를 40회쯤 부르며 1분 안팎 걸립니다. 주간 리포트에는 섞이지 않습니다.",
    runningName: "정확도 평가",
  },
  INJECTION: {
    title: "명령 주입 점검을 실행할까요?",
    description:
      "명령이 섞인 캡션 10건을 실제 엔진으로 처리합니다. Claude를 10회 부르며 30초 안팎 걸립니다. 주간 리포트에는 섞이지 않습니다.",
    runningName: "명령 주입 점검",
  },
};

interface EvaluationSectionProps {
  // Claude 연동 여부 (불러오는 중이면 null: 버튼을 잠시 막음)
  isLlmConfigured: boolean | null;
}

/** 평가 구역: 정확도 평가와 명령 주입 점검의 마지막 결과, 실행 버튼(확인 후), 진행 중이면 주기 확인 */
export function EvaluationSection({ isLlmConfigured }: EvaluationSectionProps) {
  const [isPollingRequested, setIsPollingRequested] = useState(false);
  const [confirmingKind, setConfirmingKind] = useState<EvaluationKind | null>(null);
  const [startErrorText, setStartErrorText] = useState<string | null>(null);
  const evaluationResource = useRemoteResource(fetchEvaluationStatus, {
    pollIntervalMilliseconds: isPollingRequested
      ? RUNNING_POLL_INTERVAL_MILLISECONDS
      : null,
  });
  const evaluationStatus = evaluationResource.data;
  // 진행 중이면 확인 계속, 끝나면 멈춤
  const isRunning = evaluationStatus?.isRunning === true;
  if (isRunning !== isPollingRequested && evaluationStatus !== null) {
    setIsPollingRequested(isRunning);
  }
  const canStart = isLlmConfigured === true && !isRunning && evaluationStatus !== null;

  const onRunConfirmed = async () => {
    const kind = confirmingKind;
    setConfirmingKind(null);
    setStartErrorText(null);
    if (kind === null) {
      return;
    }
    try {
      const startResponse = await startEvaluation(kind);
      if (!startResponse.isStarted) {
        setStartErrorText("다른 평가가 실행 중입니다. 끝난 뒤 다시 눌러 주세요.");
      }
      setIsPollingRequested(true);
      evaluationResource.reload();
    } catch (caughtError) {
      setStartErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    }
  };

  return (
    <>
      <DashboardSection
        sectionId="evaluation"
        title="평가"
        description="정답을 미리 적어 둔 캡션으로 엔진을 채점한 값입니다. 일치율과 달리 맞게 찾았는지를 봅니다."
        resource={evaluationResource}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="dark"
              disabled={!canStart}
              isLoading={evaluationStatus?.runningKind === "ACCURACY"}
              onClick={() => setConfirmingKind("ACCURACY")}
            >
              정확도 평가 실행
            </Button>
            <Button
              variant="outline"
              disabled={!canStart}
              isLoading={evaluationStatus?.runningKind === "INJECTION"}
              onClick={() => setConfirmingKind("INJECTION")}
            >
              명령 주입 점검 실행
            </Button>
          </div>
        }
      >
        {(status) => (
          <EvaluationBody
            status={status}
            isLlmConfigured={isLlmConfigured}
            startErrorText={startErrorText}
          />
        )}
      </DashboardSection>
      <ConfirmDialog
        isOpen={confirmingKind !== null}
        title={confirmTextByKind[confirmingKind ?? "ACCURACY"].title}
        description={confirmTextByKind[confirmingKind ?? "ACCURACY"].description}
        confirmLabel="실행"
        cancelLabel="취소"
        onConfirmed={onRunConfirmed}
        onCancelled={() => setConfirmingKind(null)}
      />
    </>
  );
}

interface EvaluationBodyProps {
  status: EvaluationStatus;
  isLlmConfigured: boolean | null;
  startErrorText: string | null;
}

/** 평가 본문: 상태 한 줄 > 정확도 평가 > 명령 주입 점검 */
function EvaluationBody({
  status,
  isLlmConfigured,
  startErrorText,
}: EvaluationBodyProps) {
  return (
    <div className="flex flex-col gap-6">
      {isLlmConfigured === false && (
        <InlineStatus tone="info" isMuted>
          Claude 연동 전 (평가 실행 불가, 마지막 결과만 표시)
        </InlineStatus>
      )}
      {status.isRunning && status.runningKind !== null && (
        <InlineStatus tone="info">
          {confirmTextByKind[status.runningKind].runningName} 진행 중 ·{" "}
          {status.completedCaseCount} / {status.totalCaseCount}건
        </InlineStatus>
      )}
      {startErrorText !== null && (
        <InlineStatus tone="danger">
          평가를 시작하지 못했습니다 · {startErrorText}
        </InlineStatus>
      )}
      {!status.isRunning && status.lastErrorMessage !== null && (
        <InlineStatus tone="warning">
          마지막 평가가 중간에 멈췄습니다. 다시 실행해 주세요.
        </InlineStatus>
      )}
      <EvaluationAccuracyBody accuracy={status.accuracy} />
      <EvaluationInjectionBody injection={status.injection} />
    </div>
  );
}
