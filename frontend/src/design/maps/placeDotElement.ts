/**
 * 지도 장소 원 요소 (Leaflet 과 Google 이 공유): 생성, 선택 표시, 깜빡임 박자 맞춤
 * 모양은 routeMap.css 의 .seoulit-place-dot 이 정함 (크기 고정, 그림자만 깜빡임)
 */

export interface PlaceDotElementOptions {
  // 점 색 클래스 (그림자도 같은 색을 따라감)
  colorClassName: string;
  // 도움말과 접근성 이름
  label: string;
  onSelected: () => void;
}

/** 원 1개: button(키보드 접근) 에 색 클래스를 그대로 붙임 */
export function createPlaceDotElement({ colorClassName, label, onSelected }: PlaceDotElementOptions): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.className = `seoulit-place-dot ${colorClassName}`;
  element.title = label;
  element.setAttribute("aria-label", label);
  element.addEventListener("click", onSelected);
  setPlaceDotSelected(element, false);
  return element;
}

/** 선택 표시: 그림자 한 겹 더 (크기·테두리는 그대로) */
export function setPlaceDotSelected(element: HTMLElement, isSelected: boolean) {
  element.dataset.isSelected = String(isSelected);
  element.setAttribute("aria-pressed", String(isSelected));
  // 새로 켜진 그림자 층도 같은 박자로 (붙기 전에는 깜빡임이 아직 없어 건너뜀)
  if (isSelected) syncPlaceDotGlowPhase(element);
}

/** 문서 시계 기준으로 깜빡임 시작점 통일 (원마다 붙는 시점이 달라도 같은 박자) */
export function syncPlaceDotGlowPhase(element: HTMLElement) {
  element.getAnimations({ subtree: true }).forEach((animation) => {
    animation.startTime = 0;
  });
}
