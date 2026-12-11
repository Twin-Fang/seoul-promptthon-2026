import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Icon } from "@/design/components/Icon";

/** AI 브리핑: 이번 주 달라진 점과 먼저 할 일 (서버가 보관한 글, 만들지 못했으면 그리지 않음) */
export function BriefingCard({ briefing }: { briefing: OperatorBriefing }) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") {
    return null;
  }
  return (
    <section
      aria-labelledby="briefing-title"
      className="flex flex-col gap-4 rounded-notice bg-inverse px-6 py-5 text-on-inverse"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="briefing-title" className="flex items-center gap-2 text-base font-extrabold">
          <Icon name="sparkles" />
          AI 브리핑
        </h2>
        <span className="text-xs text-on-inverse/65">
          {formatSeoulDateTime(briefing.generatedAt)} 기준
        </span>
      </div>
      <p className="text-lg font-bold">{briefing.summary}</p>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-bold text-on-inverse/65">달라진 점</h3>
          <ul className="flex flex-col gap-1.5 text-sm">
            {briefing.highlights.map((text) => (
              <li key={text} className="flex gap-2"><span aria-hidden>·</span>{text}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-bold text-on-inverse/65">먼저 할 일</h3>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
            {briefing.priorities.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
