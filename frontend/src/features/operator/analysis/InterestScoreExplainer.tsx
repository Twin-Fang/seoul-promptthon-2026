import { Collapsible } from "@/design/components/Collapsible";

/** "관심 지수란?" 설명 카드: 제목 + 한 줄만 보이고, 자세한 설명과 서버 계산식은 접어 둠 */
export function InterestScoreExplainer({ interestScoreFormula }: { interestScoreFormula: string }) {
  return (
    <section className="flex flex-col gap-1.5 rounded-notice border border-border bg-surface-muted px-6 py-5">
      <h2 className="text-base font-extrabold text-text">관심 지수란?</h2>
      <p className="text-sm text-text-muted">조회수·좋아요·댓글을 합친 값, 가장 높은 곳이 100</p>
      <Collapsible summary="자세히 보기" summaryClassName="text-xs font-semibold text-text-muted">
        <div className="flex flex-col gap-2 pt-2 text-xs text-text-muted">
          <ul className="flex list-disc flex-col gap-1 pl-4">
            <li>
              조회수는 값이 너무 커서 그대로 더하면 영상 한두 개가 순위를 독점하므로 완만하게 줄여 계산합니다.
            </li>
            <li>여행자가 직접 제출한 영상은 가산점이 있습니다.</li>
            <li>지수는 순위를 보는 용도입니다. 실제 반응은 오른쪽 원본 숫자로 확인하세요.</li>
          </ul>
          <p className="break-words">{interestScoreFormula}</p>
        </div>
      </Collapsible>
    </section>
  );
}
