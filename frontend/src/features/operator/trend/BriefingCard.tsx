import type { CSSProperties } from "react";
import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { addThousandsSeparatorsToText, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { AiBadge } from "@/design/components/AiBadge";
import { CountUpText } from "@/design/components/CountUpText";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";
import { toDottedDate } from "../todo/todoFormatters";
import { toDisplayableSections } from "./briefingTopics";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

// 등장 순서: 0 머리줄, 1 결론, 2~ 소제목 칸 (칸 안 문장은 칸보다 한 칸씩 뒤)
const SUMMARY_ORDER = 1;
const FIRST_SECTION_ORDER = 2;

function toStaggerStyle(order: number): CSSProperties {
  return { "--seoulit-stagger-order": order } as CSSProperties;
}

/** AI 브리핑: 오로라 면 위 한 줄 결론 + 소제목별 유리 칸 (칸을 누르면 해당 화면, 글 속 큰 숫자는 쉼표를 넣고 올라가며 보임, 결론·칸·문장은 차례로 떠오름) */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") return null;
  const generatedAt = formatSeoulDateTime(briefing.generatedAt);
  const sections = toDisplayableSections(briefing.sections);

  return (
    <section aria-labelledby="briefing-title" className="seoulit-aurora flex flex-col gap-8 rounded-panel border border-border p-5 sm:p-7">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="briefing-title"><AiBadge label="AI 브리핑" sparkleState="idle" /></h2>
          {generatedAt && <time dateTime={briefing.generatedAt} className="text-xs text-text-muted tabular-nums">{toDottedDate(generatedAt)} 기준</time>}
        </div>
        <p style={toStaggerStyle(SUMMARY_ORDER)} className="seoulit-stagger max-w-5xl animate-rise text-title font-semibold tracking-tight break-words text-text">
          <CountUpText text={addThousandsSeparatorsToText(briefing.summary)} />
        </p>
      </header>
      {sections.length > 0 && (
        // 2열 격자: 섹션이 홀수면 마지막 칸을 가로로 꽉 채워 빈칸을 없앰
        <ul className="grid gap-3 lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
          {sections.map((section, sectionIndex) => (
            <li key={section.topic} style={toStaggerStyle(FIRST_SECTION_ORDER + sectionIndex)} className="seoulit-stagger flex animate-rise">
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
                      style={toStaggerStyle(FIRST_SECTION_ORDER + sectionIndex + 1 + order)}
                      className="seoulit-stagger animate-rise text-sm break-words text-text"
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
