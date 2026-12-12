import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";

/** 순위표에서 필요할 때 바로 계산 근거를 확인한다. */
export function InterestScoreExplainer({ interestScoreFormula }: { interestScoreFormula: string }) {
  return (
    <div className="rounded-control bg-surface-muted px-3 py-2">
      <Collapsible
        summary={<span className="inline-flex items-center gap-1.5"><Icon name="info" className="size-4 text-accent-text" /> 관심 지수란?</span>}
        summaryClassName="text-sm font-semibold"
      >
        <div className="flex max-w-prose flex-col gap-2 pb-1 pt-2 text-sm text-text-muted">
          <p>조회수·좋아요·댓글을 바탕으로 장소별 반응을 비교한 값입니다. 조회수가 유난히 높은 영상의 영향은 줄이고, 여행자가 직접 제출한 영상에는 가산점을 줍니다.</p>
          <p>가장 높은 장소가 100입니다. 실제 반응은 표의 조회수·좋아요·댓글에서 확인해 주세요.</p>
          {interestScoreFormula && <p className="break-words text-xs">{interestScoreFormula}</p>}
        </div>
      </Collapsible>
    </div>
  );
}
