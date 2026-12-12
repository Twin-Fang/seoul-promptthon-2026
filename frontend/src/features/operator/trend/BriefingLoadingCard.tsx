import { AiMark } from "@/design/components/AiMark";
import { Skeleton } from "@/design/components/Skeleton";

/** AI 브리핑 칸 로딩: 저장본이 없어 처음 만드는 동안 이 칸만 자리를 잡고(별이 빠르게 돎), 나머지 카드는 먼저 그림 */
export function BriefingLoadingCard() {
  return (
    <section aria-labelledby="briefing-title" role="status" className="seoulit-aurora flex flex-col gap-6 rounded-panel border border-border p-5 sm:p-7">
      <header className="flex flex-col gap-4">
        <h2 id="briefing-title"><AiMark label="AI 브리핑" sparkleState="generating" size="md" /></h2>
        <p className="text-sm text-text-muted">브리핑을 만들고 있습니다.</p>
        <Skeleton className="h-8 w-full max-w-3xl" />
      </header>
      <div className="grid gap-3 lg:grid-cols-2">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </section>
  );
}
