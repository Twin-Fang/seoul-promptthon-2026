import type { PipelineStep } from "@/api/seoulitApiTypes";
import { formatCount, formatDuration } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { SectionHeader } from "@/design/components/SectionHeader";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface PipelineStepsPanelProps {
  pipelineSteps: PipelineStep[];
  elapsedMilliseconds: number;
  messages: TravelerMessages;
}

/** 처리 과정 패널: 단계별 시간·호출 수·결과 수·토큰, 전체 시간 (단계 이름은 화면 언어, 없으면 서버 이름) */
export function PipelineStepsPanel({
  pipelineSteps,
  elapsedMilliseconds,
  messages,
}: PipelineStepsPanelProps) {
  const columns: Array<DataTableColumn<PipelineStep>> = [
    {
      columnKey: "step",
      header: messages.pipelineStepHeader,
      renderCell: (pipelineStep) => (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={pipelineStep.isSuccess ? "accent" : "danger"}>
            {pipelineStep.step}
          </Badge>
          <span>
            {messages.pipelineStepLabelByStepId[pipelineStep.step] ??
              pipelineStep.label}
          </span>
          {!pipelineStep.isSuccess && (
            <Badge tone="danger">{messages.pipelineFailedBadge}</Badge>
          )}
        </div>
      ),
    },
    {
      columnKey: "duration",
      header: messages.pipelineDurationHeader,
      isNumeric: true,
      renderCell: (pipelineStep) =>
        formatDuration(pipelineStep.durationMilliseconds),
    },
    {
      columnKey: "calls",
      header: messages.pipelineCallsHeader,
      isNumeric: true,
      renderCell: (pipelineStep) => formatCount(pipelineStep.callCount),
    },
    {
      columnKey: "results",
      header: messages.pipelineResultsHeader,
      isNumeric: true,
      renderCell: (pipelineStep) => formatCount(pipelineStep.resultCount),
    },
    {
      columnKey: "tokens",
      header: messages.pipelineTokensHeader,
      isNumeric: true,
      isHiddenOnSmallScreen: true,
      renderCell: (pipelineStep) =>
        pipelineStep.inputTokens === null && pipelineStep.outputTokens === null
          ? "-"
          : `${formatCount(pipelineStep.inputTokens)} / ${formatCount(pipelineStep.outputTokens)}`,
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        title={messages.pipelineTitle}
        description={messages.pipelineDescription}
        action={
          <Badge tone="neutral">
            {messages.formatTotalElapsed(formatDuration(elapsedMilliseconds))}
          </Badge>
        }
      />
      <DataTable
        caption={messages.pipelineTitle}
        columns={columns}
        rows={pipelineSteps}
        getRowKey={(pipelineStep) => pipelineStep.step}
      />
    </section>
  );
}
