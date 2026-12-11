// 머리줄 알약 면(시안 Group 17): 반경 100, 흰 60%, 선 1, 흐림 40, 그림자 4 4 10 3%. 홈·결과·좋아요 공통 단일 원본
export const floatingPillSurfaceClassName =
  "rounded-bar border border-border/60 bg-canvas/60 shadow-bar backdrop-blur-[2.5rem]";

// 맨 위 평평한 면: 투명, 그림자·흐림 없음 (알약과 같은 속성이라 부드럽게 이어짐)
const flatSurfaceClassName = "rounded-none border border-transparent bg-transparent shadow-none backdrop-blur-none";

// 전환 시간·가속은 토큰만 사용 (reduce-motion 은 motion.css 전역 규칙이 즉시 전환으로 처리)
const surfaceTransitionClassName = "transition-all duration-(--seoulit-duration-base) ease-spring";

/** 머리줄 면 클래스: 스크롤 전 투명 평면 <-> 스크롤 후 반투명 블러 알약 (높이·여백 변화는 호출부가 isFloating 으로 덧붙임) */
export function toFloatingBarSurfaceClassName(isFloating: boolean): string {
  return `${surfaceTransitionClassName} ${isFloating ? floatingPillSurfaceClassName : flatSurfaceClassName}`;
}
