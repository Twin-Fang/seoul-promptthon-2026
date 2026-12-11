/**
 * 지도 위 지역 원 1개의 HTML 조각: 반투명 원 + 안쪽 숫자 + 아래 지역 이름 + 선택된 급상승의 번지는 고리
 * 구글·Leaflet 이 같은 조각을 써서 모양과 동작이 같음 (크기 변화는 CSS 전환)
 */

export interface BubbleState {
  // 원 안에 쓰는 쇼츠 수
  count: number;
  radiusRem: number;
  isRising: boolean;
  // 급상승 기준에는 못 미치지만 이전 4주보다 늘어난 지역
  isGrowing: boolean;
  isSelected: boolean;
  // 이름을 항상 보일지 (아니면 원에 올릴 때만)
  isLabelVisible: boolean;
  // 이름 옆 증가량 "+17" (늘지 않았으면 빈 글자)
  deltaText: string;
  // 원 설명 글 "이전 4주 0 → 최근 4주 17 (+17)"
  changeText: string;
}

export interface BubbleElement {
  root: HTMLElement;
  update: (state: BubbleState) => void;
}

const ROOT_CLASS_NAME =
  "group absolute hover:z-10 top-0 left-0 -translate-x-1/2 -translate-y-1/2 transition-[width,height] duration-(--seoulit-duration-slow) ease-out";
const CIRCLE_BASE_CLASS_NAME =
  "absolute inset-0 flex cursor-pointer items-center justify-center rounded-full border text-xs font-extrabold text-text tabular-nums transition-colors duration-(--seoulit-duration-base)";
const RISING_CLASS_NAME = "border-accent bg-accent/35";
const GROWING_CLASS_NAME = "border-accent/50 bg-accent/15";
const REGULAR_CLASS_NAME = "border-text-subtle bg-text-muted/25";
const SELECTED_CLASS_NAME = "border-2 border-inverse";
const RING_CLASS_NAME =
  "pointer-events-none absolute inset-0 animate-ripple rounded-full border-2 border-accent";
const NAME_CLASS_NAME =
  "seoulit-area-label pointer-events-none absolute top-full left-1/2 mt-0.5 -translate-x-1/2 whitespace-nowrap transition-opacity duration-(--seoulit-duration-fast)";
const NAME_VISIBLE_CLASS_NAME = "opacity-100";
// 겹치는 이름은 숨기고 원에 올리면 보임
const NAME_HIDDEN_CLASS_NAME = "opacity-0 group-hover:opacity-100";

function createElementWithClass(className: string): HTMLElement {
  const element = document.createElement("div");
  element.className = className;
  return element;
}

/** 지역 원 조각 만들기: update 로 크기·색·선택만 바꿈 (누르면 onSelected) */
export function createBubbleElement(
  areaName: string,
  onSelected: () => void,
): BubbleElement {
  const root = createElementWithClass(ROOT_CLASS_NAME);
  const circle = createElementWithClass(CIRCLE_BASE_CLASS_NAME);
  const name = createElementWithClass(NAME_CLASS_NAME);
  const ring = createElementWithClass(RING_CLASS_NAME);
  name.textContent = areaName;
  circle.setAttribute("role", "button");
  circle.setAttribute("aria-label", areaName);
  circle.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelected();
  });
  root.append(circle, name);

  return {
    root,
    update: ({ count, radiusRem, isRising, isGrowing, isSelected, isLabelVisible, deltaText, changeText }) => {
      const diameterRem = `${radiusRem * 2}rem`;
      root.style.width = diameterRem;
      root.style.height = diameterRem;
      circle.textContent = String(count);
      circle.title = `${areaName} · 쇼츠 ${count}개 · ${changeText}`;
      name.textContent = deltaText === "" ? areaName : `${areaName} ${deltaText}`;
      name.className = [NAME_CLASS_NAME, isLabelVisible || isSelected ? NAME_VISIBLE_CLASS_NAME : NAME_HIDDEN_CLASS_NAME].join(" ");
      circle.className = [
        CIRCLE_BASE_CLASS_NAME,
        isRising ? RISING_CLASS_NAME : isGrowing ? GROWING_CLASS_NAME : REGULAR_CLASS_NAME,
        isSelected ? SELECTED_CLASS_NAME : "",
      ].join(" ");
      // 선택된 급상승 원만 번져 나가는 고리 (움직임 줄이기에서는 고정 고리)
      if (isSelected && isRising) root.prepend(ring);
      else ring.remove();
    },
  };
}
