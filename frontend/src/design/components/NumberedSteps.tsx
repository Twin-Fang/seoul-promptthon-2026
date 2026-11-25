interface NumberedStepsProps {
  // 순서대로 한 줄씩
  steps: string[];
}

/** 큰 숫자 단계 줄: 110px 라벤더 숫자 + 설명 (넓은 화면 가로 3칸) */
export function NumberedSteps({ steps }: NumberedStepsProps) {
  return (
    <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
      {steps.map((step, stepIndex) => (
        <li key={step} className="flex items-start gap-6">
          <span
            aria-hidden
            className="text-numeral font-semibold tracking-tight text-accent"
          >
            {stepIndex + 1}
          </span>
          <p className="pt-2 text-lead text-text">{step}</p>
        </li>
      ))}
    </ol>
  );
}
