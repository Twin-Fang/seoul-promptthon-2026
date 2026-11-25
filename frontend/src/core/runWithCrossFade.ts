import { flushSync } from "react-dom";

/** 화면 갱신을 교차 페이드로 감쌈 (View Transitions 미지원·움직임 줄이기면 바로 실행) */
export function runWithCrossFade(applyUpdate: () => void): void {
  const canCrossFade =
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!canCrossFade) {
    applyUpdate();
    return;
  }
  // 전환 캡처 전에 React 갱신이 끝나도록 동기 반영
  document.startViewTransition(() => flushSync(applyUpdate));
}
