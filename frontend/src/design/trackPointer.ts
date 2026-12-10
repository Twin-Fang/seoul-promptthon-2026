import type { PointerEvent } from "react";

/** 마우스 위치를 CSS 변수로 전달 (.seoulit-spotlight 의 빛이 따라다님) */
export function trackPointer(event: PointerEvent<HTMLElement>) {
  const element = event.currentTarget;
  const bounds = element.getBoundingClientRect();
  element.style.setProperty("--seoulit-spot-x", `${event.clientX - bounds.left}px`);
  element.style.setProperty("--seoulit-spot-y", `${event.clientY - bounds.top}px`);
}
