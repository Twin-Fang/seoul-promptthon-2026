"use client";

import { useState } from "react";
import {
  createWeeklyReportSummary,
  downloadWeeklyReportCsv,
  downloadWeeklyReportMarkdown,
} from "@/api/seoulitApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { saveBlobAsFile } from "@/core/saveBlobAsFile";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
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

/** 리포트 도구: AI 요약 만들기, CSV·보고서 초안(.md) 내려받기 (토큰을 실어 받음) */
export function ReportTools({
  weekStart,
  isSummaryAvailable,
}: ReportToolsProps) {
  const [runningTool, setRunningTool] = useState<ReportToolName | null>(null);
  const [summaryLines, setSummaryLines] = useState<string[] | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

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
          variant="secondary"
          isLoading={runningTool === "summary"}
          disabled={isRunning || !isSummaryAvailable}
          onClick={onSummaryRequested}
        >
          AI 요약 만들기
        </Button>
        <Button
          variant="secondary"
          isLoading={runningTool === "csv"}
          disabled={isRunning}
          onClick={onCsvDownloadRequested}
        >
          CSV 내려받기
        </Button>
        <Button
          variant="secondary"
          isLoading={runningTool === "markdown"}
          disabled={isRunning}
          onClick={onMarkdownDownloadRequested}
        >
          보고서 초안(.md) 내려받기
        </Button>
        {!isSummaryAvailable && (
          <span className="text-xs text-text-muted">
            Claude 연동 전 (AI 요약 사용 불가)
          </span>
        )}
      </div>

      {errorText !== null && (
        <InlineStatus tone="danger">{errorText}</InlineStatus>
      )}

      {summaryLines !== null && (
        <Card className="animate-fade-in">
          <p className="text-xs font-bold tracking-widest text-accent">
            AI 요약
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Claude가 집계 숫자와 장소 이름만 받아 쓴 문장입니다. 영상 원문은
            전달하지 않습니다.
          </p>
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-sm text-text">
            {summaryLines.map((summaryLine) => (
              <li key={summaryLine}>{summaryLine}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
