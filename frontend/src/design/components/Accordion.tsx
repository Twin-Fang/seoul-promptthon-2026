import { Collapsible } from "./Collapsible";

export interface AccordionItem {
  itemKey: string;
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
}

/** 아코디언: 질문 목록 (위 잉크 선, 항목 사이 절취선, 질문은 명조) */
export function Accordion({ items }: AccordionProps) {
  return (
    <div className="border-t border-text">
      {items.map((item) => (
        <div key={item.itemKey} className="perforation-bottom py-5 sm:py-6">
          <Collapsible
            summary={item.question}
            summaryClassName="font-display text-lg sm:text-lead font-semibold"
          >
            <p className="max-w-prose pt-3 text-base text-text-muted">
              {item.answer}
            </p>
          </Collapsible>
        </div>
      ))}
    </div>
  );
}
