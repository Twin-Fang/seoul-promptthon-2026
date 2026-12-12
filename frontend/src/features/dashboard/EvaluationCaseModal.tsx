"use client";

import type {
  AccuracyCaseResult,
  AccuracyPlaceResult,
} from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { Modal } from "@/design/components/Modal";
import {
  toExtractionOutcomeBadge,
  toMatchOutcomeBadge,
} from "./evaluationLabels";

interface EvaluationCaseModalProps {
  isOpen: boolean;
  cases: AccuracyCaseResult[];
  onCloseRequested: () => void;
}

// 표 1행: 캡션 1건의 장소 1곳 (장소가 없는 캡션은 place = null 로 1행)
interface CaseRow {
  rowKey: string;
  caseResult: AccuracyCaseResult;
  place: AccuracyPlaceResult | null;
  // 같은 캡션의 첫 행에만 캡션을 적음
  isFirstRowOfCase: boolean;
}

function toCaseRows(cases: AccuracyCaseResult[]): CaseRow[] {
  return cases.flatMap((caseResult): CaseRow[] =>
    caseResult.places.length === 0
      ? [
          {
            rowKey: caseResult.caseId,
            caseResult,
            place: null,
            isFirstRowOfCase: true,
          },
        ]
      : caseResult.places.map((place, placeIndex) => ({
          rowKey: `${caseResult.caseId}-${placeIndex}`,
          caseResult,
          place,
          isFirstRowOfCase: placeIndex === 0,
        })),
  );
}

const caseColumns: Array<DataTableColumn<CaseRow>> = [
  {
    columnKey: "caption",
    header: "캡션",
    renderCell: ({ caseResult, isFirstRowOfCase }) =>
      isFirstRowOfCase && (
        <span className="flex max-w-xs flex-col gap-0.5 py-2">
          <span className="text-xs font-semibold text-text-muted">
            {toKoreanLanguageName(caseResult.language)}
            {caseResult.isEngineFailed && " · 엔진 호출 실패"}
          </span>
          <span className="line-clamp-3 text-sm text-text">
            {caseResult.caption}
          </span>
        </span>
      ),
  },
  {
    columnKey: "place",
    header: "정답과 엔진 결과",
    renderCell: ({ place }) =>
      place === null ? (
        <span className="text-sm text-text-muted">
          정답: 장소 없음 · 엔진도 뽑지 않음
        </span>
      ) : (
        <span className="flex flex-col gap-0.5 py-2 text-sm">
          <span className="text-text">
            정답 {place.expectedName ?? "없음"}
            {place.expectedOfficialTitle !== null &&
              ` (공식 ${place.expectedOfficialTitle})`}
          </span>
          <span className="text-text-muted">
            엔진 {place.extractedName ?? "뽑지 않음"}
            {place.matchedTitle !== null && ` > ${place.matchedTitle}`}
          </span>
        </span>
      ),
  },
  {
    columnKey: "outcome",
    header: "판정",
    renderCell: ({ place }) => {
      if (place === null) {
        return <Badge tone="verified">정답</Badge>;
      }
      const extractionBadge = toExtractionOutcomeBadge(place.extractionOutcome);
      const matchBadge = toMatchOutcomeBadge(place.matchOutcome);
      return (
        <span className="flex flex-wrap gap-1 py-2">
          <Badge tone={extractionBadge.tone}>{extractionBadge.label}</Badge>
          {place.extractionOutcome === "FOUND" && (
            <Badge tone={matchBadge.tone}>{matchBadge.label}</Badge>
          )}
        </span>
      );
    },
  },
];

/** 캡션별 채점 결과 모달: 캡션, 정답과 엔진 결과, 추출·대조 판정 */
export function EvaluationCaseModal({
  isOpen,
  cases,
  onCloseRequested,
}: EvaluationCaseModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      title="캡션별 평가 결과"
      description="팀이 직접 쓴 평가용 캡션과 정답입니다. 실제 수집 영상이 아닙니다."
      closeLabel="닫기"
      placement="side"
      onCloseRequested={onCloseRequested}
    >
      <DataTable paginationName="evaluation-cases"
        caption="캡션별 평가 결과"
        columns={caseColumns}
        rows={toCaseRows(cases)}
        getRowKey={(caseRow) => caseRow.rowKey}
      />
    </Modal>
  );
}
