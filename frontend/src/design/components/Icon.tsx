export type IconName =
  | "check"
  | "checkCircle"
  | "chevronRight"
  | "chevronDown"
  | "arrowRight"
  | "arrowUpRight"
  | "copy"
  | "close"
  | "share"
  | "qr"
  | "mapPin"
  | "warning"
  | "question"
  | "theme";

interface IconProps {
  name: IconName;
  // 크기 클래스 (기본 size-4)
  className?: string;
}

// 아이콘 이름 > 24x24 선 경로 (직접 그린 단순 도형)
const pathByIconName: Record<IconName, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  checkCircle: "M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.3l2.8 2.8L16.2 9.6",
  chevronRight: "M9 5l7 7-7 7",
  chevronDown: "M5 9l7 7 7-7",
  arrowRight: "M4 12h16M14 6l6 6-6 6",
  arrowUpRight: "M7 17L17 7M8 7h9v9",
  copy: "M9 9h10v11H9zM5 15V4h10",
  close: "M6 6l12 12M18 6L6 18",
  share: "M12 15V4M8 8l4-4 4 4M5 12v7h14v-7",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z",
  mapPin: "M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  warning: "M12 4l9 16H3zM12 10v5M12 17.5v.5",
  question: "M8.5 9a3.5 3.5 0 116 2.4c-1.2 1-2.5 1.6-2.5 3.6M12 18.5v.5",
  theme: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v18",
};

/** 선 아이콘: 글자색을 따르는 24x24 SVG (장식용, 보조 기술에는 숨김) */
export function Icon({ name, className = "size-4" }: IconProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={pathByIconName[name]} />
    </svg>
  );
}
