/**
 * 차트 색: Chart.js 는 CSS 클래스를 못 쓰므로 토큰 클래스(bg-*)의 실제 색 값을 읽음
 * 브라우저에서만 호출 (document 필요), 라이트·다크는 지금 적용된 값
 */

export interface ChartColors {
  ink: string;
  accent: string;
  accentSoft: string;
  verified: string;
  neutral: string;
  grid: string;
  mutedText: string;
  surface: string;
}

/** 토큰 클래스(bg-*) > 실제 배경색 값 */
export function readClassBackgroundColor(className: string): string {
  const probe = document.createElement("span");
  probe.className = className;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

export function readChartColors(): ChartColors {
  return {
    ink: readClassBackgroundColor("bg-text"),
    accent: readClassBackgroundColor("bg-accent"),
    accentSoft: readClassBackgroundColor("bg-accent-soft"),
    verified: readClassBackgroundColor("bg-verified"),
    neutral: readClassBackgroundColor("bg-border-strong"),
    grid: readClassBackgroundColor("bg-border"),
    mutedText: readClassBackgroundColor("bg-text-muted"),
    surface: readClassBackgroundColor("bg-surface"),
  };
}
