import { Collapsible } from "@/design/components/Collapsible";

/** "관심 지수란?" 설명 카드: 계산 방식을 말로 풀고, 서버 계산식은 접어 둠 */
export function InterestScoreExplainer({ interestScoreFormula }: { interestScoreFormula: string }) {
  return (
    <section className="flex flex-col gap-3 rounded-notice border border-border bg-surface-muted px-6 py-5">
      <h2 className="text-lg font-extrabold text-text">관심 지수란?</h2>
      <ul className="flex flex-col gap-1.5 text-sm text-text">
        <li>장소가 나온 영상들의 조회수·좋아요·댓글을 합쳐 만든 값입니다.</li>
        <li>
          조회수는 값이 너무 커서 그대로 더하면 영상 한두 개가 순위를 독점하므로 완만하게 줄여 계산합니다.
        </li>
        <li>가장 높은 장소를 100으로 맞춰 보여 줍니다.</li>
        <li>여행자가 직접 제출한 영상은 가산점이 있습니다.</li>
      </ul>
      <p className="text-sm text-text-muted">
        지수는 순위를 보는 용도입니다. 실제 반응은 오른쪽 원본 숫자로 확인하세요.
      </p>
      <Collapsible summary="계산식 보기" summaryClassName="text-xs font-semibold text-text-muted">
        <p className="pt-2 text-xs break-words text-text-muted">{interestScoreFormula}</p>
      </Collapsible>
    </section>
  );
}
