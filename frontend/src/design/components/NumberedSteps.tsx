interface NumberedStepsProps {
  // 순서대로 한 줄씩
  steps: string[];
}

/** 큰 숫자 단계 줄: 주홍 명조 숫자 + 설명 (넓은 화면 가로 3칸, 칸 사이 절취선) */
export function NumberedSteps({ steps }: NumberedStepsProps) {
  return (
    <ol className="grid grid-cols-1 md:grid-cols-3">
      {steps.map((step, stepIndex) => (
        <li
          key={step}
          className="flex items-start gap-5 border-dashed border-border-strong py-6 not-first:border-t md:px-8 md:py-2 md:not-first:border-t-0 md:not-first:border-l md:first:pl-0"
        >
          <span
            aria-hidden
            className="font-display text-numeral font-semibold tracking-tight text-accent-text"
          >
            {stepIndex + 1}
          </span>
          <p className="pt-3 text-lg text-text">{step}</p>
        </li>
      ))}
    </ol>
  );
}
