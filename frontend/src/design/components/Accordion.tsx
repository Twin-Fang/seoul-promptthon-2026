import { Collapsible } from "./Collapsible";

export interface AccordionItem {
  itemKey: string;
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
}

/** 아코디언: 질문 목록, 항목 사이 1px 선 (촘촘한 목록이라 테두리 사용) */
export function Accordion({ items }: AccordionProps) {
  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {items.map((item) => (
        <div key={item.itemKey} className="px-5 py-6 sm:px-14">
          <Collapsible summary={item.question} summaryClassName="text-lead font-semibold">
            <p className="max-w-prose pt-4 text-base text-text-muted">
              {item.answer}
            </p>
          </Collapsible>
        </div>
      ))}
    </div>
  );
}
