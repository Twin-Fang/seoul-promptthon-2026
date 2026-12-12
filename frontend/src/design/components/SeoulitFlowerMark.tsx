interface SeoulitFlowerMarkProps {
  // 크기 클래스 (기본 size-7)
  className?: string;
}

/** SEOULIT 꽃 표식: brand/seoulit-flower.png 에서 생성한 public/brand 사본 */
export function SeoulitFlowerMark({ className = "size-7" }: SeoulitFlowerMarkProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 고정 크기 정적 표식
    <img
      src="/brand/seoulit-flower.png"
      alt=""
      aria-hidden
      draggable={false}
      className={`shrink-0 select-none ${className}`}
    />
  );
}
