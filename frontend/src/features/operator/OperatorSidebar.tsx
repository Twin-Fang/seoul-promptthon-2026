import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { toVisibleMenuEntries, type OperatorView } from "./operatorNavigation";

// 메뉴 > 아이콘
const iconNameByView: Partial<Record<OperatorView, IconName>> = {
  todo: "checkCircle",
  news: "info",
  legacy: "frame",
};

interface OperatorSidebarProps {
  currentView: OperatorView;
  // 할 일 총 건수 (불러오기 전이면 null)
  todoCount: number | null;
  // 비짓서울 새 소식을 쓸 수 있을 때만 메뉴에 넣음
  isNewsAvailable: boolean;
  onViewSelected: (view: OperatorView) => void;
}

/** 운영자 사이드바: 뒤집은 잉크 면 위의 메뉴 (고른 메뉴는 종이색 알약, 할 일 건수는 주홍 알약), 좁은 화면에서는 한 줄 */
export function OperatorSidebar({
  currentView,
  todoCount,
  isNewsAvailable,
  onViewSelected,
}: OperatorSidebarProps) {
  return (
    <aside className="px-4 pt-4 sm:px-6 md:sticky md:top-20 md:w-64 md:shrink-0 md:self-start md:pt-6 md:pr-0">
      <nav
        aria-label="운영자 메뉴"
        className="rounded-panel bg-inverse p-2 text-on-inverse md:p-3"
      >
        <p className="label-caps hidden px-3 pt-2 pb-3 text-on-inverse md:block">
          콘텐츠 관리자
        </p>
        <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
          {toVisibleMenuEntries(isNewsAvailable).map(({ view, label }) => {
            const isCurrent = view === currentView;
            const iconName = iconNameByView[view];
            return (
              <li key={view} className="flex-1 md:flex-none">
                <button
                  type="button"
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => onViewSelected(view)}
                  className={joinClassNames(
                    "flex h-11 w-full items-center gap-2.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-(--seoulit-duration-fast)",
                    isCurrent
                      ? "bg-on-inverse text-inverse"
                      : "text-on-inverse hover:bg-inverse-hover",
                  )}
                >
                  {iconName && <Icon name={iconName} />}
                  {label}
                  {view === "todo" && todoCount !== null && todoCount > 0 && (
                    <span className="ml-auto rounded-full bg-accent px-2 text-xs font-bold text-on-accent tabular-nums">
                      {todoCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
