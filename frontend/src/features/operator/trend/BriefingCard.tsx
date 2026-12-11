import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { addThousandsSeparatorsToText, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { AiBadge } from "@/design/components/AiBadge";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";
import { toDottedDate } from "../todo/todoFormatters";
import { toDisplayableSections } from "./briefingTopics";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

/** AI 브리핑: 한 줄 결론 + 소제목별 문장 (섹션을 누르면 해당 화면, 글 속 큰 숫자는 쉼표를 넣어 보임) */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") return null;
  const generatedAt = formatSeoulDateTime(briefing.generatedAt);
  const sections = toDisplayableSections(briefing.sections);

  return (
    <section aria-labelledby="briefing-title" className="overflow-hidden rounded-notice border border-border bg-surface">
      <header className="flex flex-col gap-3 bg-accent-soft/20 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="briefing-title"><AiBadge label="AI 브리핑" /></h2>
          {generatedAt && <time dateTime={briefing.generatedAt} className="text-xs text-text-muted tabular-nums">{toDottedDate(generatedAt)} 기준</time>}
        </div>
        <p className="max-w-5xl text-lead font-extrabold break-words text-text">{addThousandsSeparatorsToText(briefing.summary)}</p>
      </header>
      {sections.length > 0 && (
        // 2열 격자: 섹션이 홀수면 마지막 칸을 가로로 꽉 채워 빈칸을 없앰
        <ul className="grid gap-px border-t border-border bg-border lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
          {sections.map((section) => (
            <li key={section.topic} className="flex bg-surface">
              <button
                type="button"
                onClick={() => onViewSelected(section.display.targetView)}
                className="group flex min-h-11 w-full items-start gap-3 px-5 py-4 text-left transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted active:bg-surface-strong sm:px-6"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="inline-flex items-center gap-2 font-bold text-text">
                    <Icon name={section.display.iconName} className="size-4 text-accent-text" />{section.display.title}
                  </span>
                  {section.sentences.map((sentence, order) => (
                    <span key={`${order}:${sentence}`} className="text-sm break-words text-text">{addThousandsSeparatorsToText(sentence)}</span>
                  ))}
                </span>
                <Icon name="arrowRight" className="mt-1 size-4 shrink-0 text-text-muted transition-colors group-hover:text-accent-text" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
