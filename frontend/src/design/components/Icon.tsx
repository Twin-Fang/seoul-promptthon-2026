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
  | "theme"
  | "link"
  | "landmark"
  | "seoul"
  | "signpost"
  | "map"
  | "rain"
  | "wind"
  | "sparkles"
  | "ticket"
  | "store"
  | "cutlery"
  | "stroller"
  | "info"
  | "video"
  | "people"
  | "sun"
  | "search"
  | "camera"
  | "cup"
  | "glass"
  | "basket"
  | "frame"
  | "tree"
  | "moon"
  | "bed"
  | "train"
  | "bus"
  | "bicycle"
  | "parking"
  | "heart"
  | "exclamation"
  | "checkSquare"
  | "bell"
  | "download"
  | "trendingUp"
  | "calendar"
  | "play"
  | "barChart"
  | "activity"
  | "sliders"
  | "globe"
  | "star"
  | "scale"
  | "toilet"
  | "home"
  | "clock"
  | "building"
  | "phone"
  | "eye";

interface IconProps {
  name: IconName;
  // 안을 채움 (선택된 하트)
  isFilled?: boolean;
  // 선 두께 (기본 2, 머리줄 아이콘은 1.5)
  strokeWidth?: number;
  // 크기 클래스 (기본 size-4)
  className?: string;
}

// 아이콘 이름 > 24x24 선 경로 (직접 그린 단순 도형)
const pathByIconName: Record<IconName, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  train: "M7 3h10a2 2 0 012 2v10a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM5 10h14M9 14h.01M15 14h.01M9 17l-2 4M15 17l2 4",
  bus: "M6 4h12a2 2 0 012 2v11H4V6a2 2 0 012-2zM4 11h16M8 14h.01M16 14h.01M7 17v3M17 17v3",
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
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  landmark: "M3 9l9-5 9 5zM6 11v6M10 11v6M14 11v6M18 11v6M4 20h16",
  seoul: "M12 21a9 9 0 100-18 9 9 0 000 18zM15 9.2c-.6-1-1.7-1.5-3-1.5-1.6 0-2.9.8-2.9 2.1 0 2.9 6 1.5 6 4.4 0 1.3-1.4 2.1-3.1 2.1-1.4 0-2.600-.6-3.2-1.6",
  signpost: "M12 3v18M5 6h12l3 3-3 3H5z",
  bicycle: "M6 19a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM18 19a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM6 15.500L9.500 7H14l4 8.500M9.500 7L12 15.500M8 5h3",
  parking: "M12 21a9 9 0 100-18 9 9 0 000 18zM10 16.500v-9h2.500a2.500 2.500 0 010 5H10",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  rain: "M7 15a4 4 0 01-.5-8 6 6 0 0111.5 1.5A3.5 3.5 0 0117 15zM8 18l-1 3M13 18l-1 3M18 18l-1 3",
  wind: "M3 8h10a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7a2.500 2.500 0 11-2.500 2.500",
  sparkles: "M9 4l1.8 4.700L15.500 10.500l-4.700 1.800L9 17l-1.800-4.700L2.500 10.500l4.700-1.800zM18 4v5M15.500 6.500h5M17 15v5M14.500 17.500h5",
  ticket: "M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4zM14 6v12",
  store: "M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6",
  cutlery: "M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-2.500 1.500-3.500 4.500-3.500 9H17",
  stroller: "M11 14V4a8 8 0 018 8v2H8L5 5H3M9.5 20a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17.5 20a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5v.5",
  video: "M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM10 9l5 3-5 3z",
  people: "M8 8a2 2 0 100-4 2 2 0 000 4zM16 8a2 2 0 100-4 2 2 0 000 4zM5 20l1.500-9h3l1.500 9M13 20l1.500-9h3l1.500 9",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3 3 0 100-6 3 3 0 000 6z",
  cup: "M5 9h11v6a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 11h1.5a2.5 2.5 0 010 5H16M9 3v3M12 3v3",
  glass: "M5 4h14l-7 8zM12 12v8M8 20h8",
  basket: "M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2",
  frame: "M4 5h16v14H4zM7 16l4-5 3 3 2-2 2 4",
  tree: "M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4",
  moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.500z",
  heart: "M12 21C7 17.6 2 13.600 2 8.600C2 5.500 4.400 3.200 7.300 3.200C9.300 3.200 11.100 4.300 12 6C12.900 4.300 14.700 3.200 16.700 3.200C19.600 3.200 22 5.500 22 8.600C22 13.600 17 17.600 12 21z",
  globe: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 2c-6 5-6 15 0 20M12 2c6 5 6 15 0 20M12 2v20M3.300 7h17.400M2 12h20M3.300 17h17.400",
  exclamation: "M12 6v8M12 18v.5",
  checkSquare: "M9 11l3 3 8-8M20 12v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1h10",
  bell: "M6 9a6 6 0 0112 0c0 7 2 8 2 8H4s2-1 2-8M10 21h4",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  trendingUp: "M3 17l6-6 4 4 8-8M15 7h6v6",
  calendar: "M4 6a1 1 0 011-1h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1zM4 10h16M8 3v4M16 3v4",
  play: "M8 5l11 7-11 7z",
  barChart: "M5 20V11M12 20V4M19 20v-6",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  star: "M12 3l2.100 6 6 2.100-6 2.100L12 19.200l-2.100-6-6-2.100 6-2.100z",
  scale: "M12 4v16M6 20h12M5 8h14M5 8l-2.500 6a3 3 0 005 0zM19 8l-2.500 6a3 3 0 005 0z",
  toilet: "M12 3v18M7.500 4a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM5.500 20v-6l-1-3h6l-1 3v6M16.500 4a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM14.500 20v-4H13l2-5h3l2 5h-1.500v4",
  home: "M3 11.5L12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-6h4v6",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5H8",
  building: "M4 21V4h9v17M13 9h7v12M2.500 21h19M7 8h3M7 12h3M7 16h3M16 13h1.500M16 17h1.500",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  phone: "M6 3h3l2 5-2.500 1.500a11 11 0 006 6L16 13l5 2v3a3 3 0 01-3 3A15 15 0 013 6a3 3 0 013-3z",
  bed: "M3 19V6M3 15h18v4M21 15v-3a3 3 0 00-3-3h-7v6M7 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
};

/** 선 아이콘: 글자색을 따르는 24x24 SVG (장식용, 보조 기술에는 숨김) */
export function Icon({ name, isFilled = false, strokeWidth = 2, className = "size-4" }: IconProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill={isFilled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={pathByIconName[name]} />
    </svg>
  );
}
