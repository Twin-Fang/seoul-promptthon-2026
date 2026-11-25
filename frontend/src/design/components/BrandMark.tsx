interface BrandMarkProps {
  // 크기 클래스 (기본 size-8)
  className?: string;
}

/** 서비스 표식: 작은 주홍 도장 (이중 원 + 명조 S, 살짝 기울임) */
export function BrandMark({ className = "size-8" }: BrandMarkProps) {
  return (
    <span
      aria-hidden
      className={`relative flex shrink-0 -rotate-12 items-center justify-center rounded-full border-2 border-accent-text text-accent-text ${className}`}
    >
      <span className="absolute inset-0.5 rounded-full border border-accent-text" />
      <span className="font-display text-sm leading-none font-bold italic">S</span>
    </span>
  );
}
