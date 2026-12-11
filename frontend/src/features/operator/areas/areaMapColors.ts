/**
 * 지도 원 색: 지도 라이브러리는 CSS 클래스를 못 쓰므로 토큰 클래스의 실제 색 값을 읽음
 * 떠오르는 곳 강조색, 그 밖의 지역 면, 고른 지역 잉크색
 */

export interface AreaMapColors {
  risingFill: string;
  regularFill: string;
  regularStroke: string;
  selectedStroke: string;
}

/** 토큰 클래스(bg-*) > 실제 배경색 값 */
function readBackgroundColor(className: string): string {
  const probe = document.createElement("span");
  probe.className = className;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

/** 지도를 그릴 때 한 번 읽음 (라이트·다크가 바뀌면 지도를 다시 그림) */
export function readAreaMapColors(): AreaMapColors {
  return {
    risingFill: readBackgroundColor("bg-accent"),
    regularFill: readBackgroundColor("bg-surface"),
    regularStroke: readBackgroundColor("bg-border-strong"),
    selectedStroke: readBackgroundColor("bg-inverse"),
  };
}
