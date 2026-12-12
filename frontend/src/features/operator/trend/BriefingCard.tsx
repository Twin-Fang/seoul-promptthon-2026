import type { CSSProperties } from "react";
import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { addThousandsSeparatorsToText, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { AiMark } from "@/design/components/AiMark";
import { CountUpText } from "@/design/components/CountUpText";
import { StreamingText } from "@/design/components/StreamingText";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";
import { toDottedDate } from "../todo/todoFormatters";
import { toDisplayableSections } from "./briefingTopics";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

// 등장 순서: 결론 글자가 흐른 뒤 소제목 칸이 하나씩 튀어나옴 (시간은 aiMarkTokens.css)
function toPopOrderStyle(order: number): CSSProperties {
  return { "--seoulit-pop-order": order } as CSSProperties;
}

/** AI 브리핑: 오로라 면 위 한 줄 결론 + 소제목별 유리 칸 (칸을 누르면 해당 화면, 글 속 큰 숫자는 쉼표를 넣고 올라가며 보임, 결론·칸·문장은 차례로 떠오름) */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") return null;
  const generatedAt = formatSeoulDateTime(briefing.generatedAt);
  const sections = toDisplayableSections(briefing.sections);
  const summaryText = addThousandsSeparatorsToText(briefing.summary);
  const scopeStyle = { "--seoulit-stream-char-count": Array.from(summaryText).length } as CSSProperties;

  return (
    <section aria-labelledby="briefing-title" style={scopeStyle} className="seoulit-aurora seoulit-stream-scope flex flex-col gap-8 rounded-panel border border-border p-5 sm:p-7">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="briefing-title"><AiMark label="AI 브리핑" sparkleState="idle" size="md" /></h2>
          {generatedAt && <time dateTime={briefing.generatedAt} className="text-xs text-text-muted tabular-nums">{toDottedDate(generatedAt)} 기준</time>}
        </div>
        <p className="max-w-5xl text-title font-semibold tracking-tight break-words text-text">
          <StreamingText text={summaryText} />
        </p>
      </header>
      {sections.length > 0 && (
        // 2열 격자: 섹션이 홀수면 마지막 칸을 가로로 꽉 채워 빈칸을 없앰
        <ul className="grid gap-3 lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
          {sections.map((section, sectionIndex) => (
            <li key={section.topic} style={toPopOrderStyle(sectionIndex)} className="seoulit-pop flex">
              <button
                type="button"
                onClick={() => onViewSelected(section.display.targetView)}
                className="group flex min-h-11 w-full items-start gap-3 rounded-field bg-surface/65 px-5 py-4 text-left transition-colors duration-(--seoulit-duration-fast) hover:bg-surface active:bg-surface-strong"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="inline-flex items-center gap-2 font-bold text-text">
                    <Icon name={section.display.iconName} className="size-4 text-text-muted" />{section.display.title}
                  </span>
                  {section.sentences.map((sentence, order) => (
                    <span
                      key={`${order}:${sentence}`}
                      className="text-sm break-words text-text"
                    >
                      <CountUpText text={addThousandsSeparatorsToText(sentence)} />
                    </span>
                  ))}
                </span>
                <Icon name="arrowRight" className="mt-1 size-4 shrink-0 text-text-muted transition-colors group-hover:text-text" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
