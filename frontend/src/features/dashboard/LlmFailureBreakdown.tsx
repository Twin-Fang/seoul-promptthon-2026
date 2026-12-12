import type { LlmFailureGroup } from "@/api/seoulitApiTypes";
import { formatCount, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";

interface LlmFailureBreakdownProps {
  llmFailureBreakdown: LlmFailureGroup[];
}

// 호출 기록의 실패 사유 > 한국어 설명 (모르는 값은 원문 그대로)
const errorKindTextByKind: Record<string, string> = {
  "request rejected 404": "없는 모델 이름으로 호출",
  "request rejected 400": "요청 형식 거절",
  "request rejected 401": "인증 실패",
  "request rejected 403": "권한 없음",
  "rate limited 429": "호출 한도 초과",
  "connection error": "연결 실패",
  "llm refused": "모델이 답을 거절",
  "output truncated by max_tokens": "답이 길어 잘림",
  "output does not match schema": "답 형식 불일치",
};

const failureColumns: Array<DataTableColumn<LlmFailureGroup>> = [
  {
    columnKey: "errorKind",
    header: "실패 사유",
    renderCell: (failureGroup) => (
      <span className="flex flex-wrap items-center gap-2">
        {errorKindTextByKind[failureGroup.errorKind] ?? failureGroup.errorKind}
        {failureGroup.isDrillTrace === true && (
          <Badge
            tone="outline"
            title="지금 설정된 모델이 아닌 이름으로 호출한 기록입니다. 대체 동작 점검 때 일부러 낸 실패입니다."
          >
            점검용 강제 실패
          </Badge>
        )}
      </span>
    ),
  },
  {
    columnKey: "operation",
    header: "작업",
    renderCell: (failureGroup) => failureGroup.operation,
  },
  {
    columnKey: "model",
    header: "모델",
    isHiddenOnSmallScreen: true,
    renderCell: (failureGroup) => failureGroup.model ?? "1차 모델 (이름 기록 없음)",
  },
  {
    columnKey: "failureCount",
    header: "횟수",
    isNumeric: true,
    renderCell: (failureGroup) => formatCount(failureGroup.failureCount),
  },
  {
    columnKey: "lastOccurredAt",
    header: "마지막 발생",
    isHiddenOnSmallScreen: true,
    renderCell: (failureGroup) => formatSeoulDateTime(failureGroup.lastOccurredAt),
  },
];

/** Claude 호출 실패 내역: 사유·작업·모델별 횟수 (기록을 지우지 않고 그대로 집계, 점검용 강제 실패는 배지로 구분) */
export function LlmFailureBreakdown({ llmFailureBreakdown }: LlmFailureBreakdownProps) {
  if (llmFailureBreakdown.length === 0) {
    return null;
  }
  return (
    <div>
      <p className="label-caps mb-2">Claude 호출 실패 내역</p>
      <DataTable paginationName="llm-failures"
        caption="Claude 호출 실패 내역"
        columns={failureColumns}
        rows={llmFailureBreakdown}
        getRowKey={(failureGroup) =>
          `${failureGroup.operation}-${failureGroup.model ?? "primary"}-${failureGroup.errorKind}`
        }
      />
    </div>
  );
}
