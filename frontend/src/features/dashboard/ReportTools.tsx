"use client";

import { useState } from "react";
import {
  createWeeklyReportSummary,
  downloadWeeklyReportCsv,
  downloadWeeklyReportMarkdown,
} from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { saveBlobAsFile } from "@/core/saveBlobAsFile";
import { AiBadge } from "@/design/components/AiBadge";
import { Button } from "@/design/components/Button";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";
import { InlineStatus } from "@/design/components/InlineStatus";
import { toDashboardErrorText } from "./dashboardLabels";

// 진행 중인 작업 3개: AI 요약, CSV, 보고서 초안
type ReportToolName = "summary" | "csv" | "markdown";

interface ReportToolsProps {
  // 대상 주 시작일 (yyyy-MM-dd)
  weekStart: string;
  // Claude 연동 여부 (false 면 AI 요약 버튼을 미리 막음)
  isSummaryAvailable: boolean;
}

/** 리포트 도구: AI 요약 만들기(확인 후 실행), CSV·보고서 초안(.md) 내려받기 (토큰을 실어 받음) */
export function ReportTools({
  weekStart,
  isSummaryAvailable,
}: ReportToolsProps) {
  const [runningTool, setRunningTool] = useState<ReportToolName | null>(null);
  const [summaryLines, setSummaryLines] = useState<string[] | null>(null);
  // 고정 문형 요약이면 AI 표식을 붙이지 않음
  const [isTemplateSummary, setIsTemplateSummary] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  // AI 요약은 Claude 호출 비용이 들어 실행 전 한 번 확인
  const [isSummaryConfirmOpen, setIsSummaryConfirmOpen] = useState(false);

  /** 도구 1건 실행: 진행 표시 > 작업 > 오류 문구 (성공·실패 공통으로 진행 표시 해제) */
  const runReportTool = async (
    toolName: ReportToolName,
    toolAction: () => Promise<void>,
  ) => {
    setRunningTool(toolName);
    setErrorText(null);
    try {
      await toolAction();
    } catch (caughtError) {
      setErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    } finally {
      setRunningTool(null);
    }
  };

  const onSummaryRequested = () =>
    runReportTool("summary", async () => {
      const summary = await createWeeklyReportSummary(weekStart);
      setSummaryLines(summary.summaryLines);
      setIsTemplateSummary(summary.isTemplateSummary === true);
    });

  const onCsvDownloadRequested = () =>
    runReportTool("csv", async () => {
      saveBlobAsFile(
        await downloadWeeklyReportCsv(weekStart),
        `seoulit-weekly-report-${weekStart}.csv`,
      );
    });

  const onMarkdownDownloadRequested = () =>
    runReportTool("markdown", async () => {
      saveBlobAsFile(
        await downloadWeeklyReportMarkdown(weekStart),
        `seoulit-weekly-report-${weekStart}.md`,
      );
    });

  const isRunning = runningTool !== null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          isLoading={runningTool === "summary"}
          disabled={isRunning || !isSummaryAvailable}
          onClick={() => setIsSummaryConfirmOpen(true)}
        >
          AI 요약 만들기
        </Button>
        <Button
          variant="outline"
          isLoading={runningTool === "csv"}
          disabled={isRunning}
          onClick={onCsvDownloadRequested}
        >
          CSV 내려받기
        </Button>
        <Button
          variant="outline"
          isLoading={runningTool === "markdown"}
          disabled={isRunning}
          onClick={onMarkdownDownloadRequested}
        >
          보고서 초안(.md) 내려받기
        </Button>
        {!isSummaryAvailable && (
          <span className="text-sm text-text-muted">
            Claude 연동 전 (AI 요약 사용 불가)
          </span>
        )}
      </div>

      {errorText !== null && (
        <InlineStatus tone="danger">{errorText}</InlineStatus>
      )}

      <ConfirmDialog
        isOpen={isSummaryConfirmOpen}
        title="AI 요약을 만들까요?"
        description="이 주의 집계 숫자와 장소 이름을 Claude에 보내 요약 문장을 받습니다. Claude 호출 비용이 듭니다."
        confirmLabel="요약 만들기"
        cancelLabel="취소"
        onConfirmed={() => {
          setIsSummaryConfirmOpen(false);
          void onSummaryRequested();
        }}
        onCancelled={() => setIsSummaryConfirmOpen(false)}
      />

      {summaryLines !== null && (
        <div className="animate-rise pt-2">
          {isTemplateSummary ? <p className="label-caps">요약</p> : <AiBadge label="AI 요약" sparkleState="idle" />}
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-base text-text">
            {summaryLines.map((summaryLine) => (
              <li key={summaryLine}>{summaryLine}</li>
            ))}
          </ul>
          {!isTemplateSummary && (
            <p className="mt-2 text-xs text-text-muted">
              Claude가 집계 숫자와 장소 이름만 받아 쓴 문장입니다. 영상 원문은
              전달하지 않습니다.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
