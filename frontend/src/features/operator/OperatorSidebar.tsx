import { saveAdminToken } from "@/core/adminSessionStore";
import { Icon, type IconName } from "@/design/components/Icon";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { joinClassNames } from "@/design/joinClassNames";
import { TravelerHomeLink } from "@/features/shared/TravelerHomeLink";
import {
  legacySectionLinks,
  toVisibleMenuEntries,
  toOperatorViewSearch,
  type OperatorView,
} from "./operatorNavigation";

// 메뉴 > 선 아이콘
const iconNameByView: Partial<Record<OperatorView, IconName>> = {
  trend: "trendingUp",
  todo: "checkSquare",
  areas: "mapPin",
  festivals: "calendar",
  news: "bell",
};

interface OperatorSidebarProps {
  currentView: OperatorView;
  // 지금 보는 기존 구역의 구역 id (기존 구역이 아니거나 고른 구역이 없으면 null)
  currentLegacySectionId: string | null;
  // 할 일 총 건수, 새 소식 건수 (불러오기 전이면 null)
  todoCount: number | null;
  newsCount: number | null;
  // 쓸 수 있을 때만 메뉴에 넣음 (새 소식, 뜨는 지역·축제)
  isNewsAvailable: boolean;
  isAreasAvailable: boolean;
  // 뜨는 지역에서 떠오르는 곳 수 (불러오기 전이면 null)
  risingAreaCount: number | null;
  onViewSelected: (view: OperatorView) => void;
  onLegacySectionSelected: (sectionId: string) => void;
}

/** 메뉴 오른쪽 건수 알약: 할 일은 주홍, 그 밖은 어두운 회색 (고른 메뉴에서는 옅은 회색) */
function MenuCount({
  count,
  isHot,
  isCurrent,
}: {
  count: number;
  isHot: boolean;
  isCurrent: boolean;
}) {
  return (
    <span
      className={joinClassNames(
        "ml-auto min-w-6 rounded-full px-1.75 text-center text-[0.71875rem] font-bold tabular-nums",
        isHot && "bg-accent text-on-accent",
        !isHot && isCurrent && "bg-surface-muted text-text",
        !isHot && !isCurrent && "bg-on-inverse/15 text-on-inverse/85",
      )}
    >
      {count}
    </span>
  );
}

/** 운영자 사이드바: 화면 높이 전체의 잉크 면 (로고, 메뉴, 기존 구역 링크, 아래 재단 이름·장소 찾기·로그아웃), 좁은 화면에서는 위에 한 덩어리 */
export function OperatorSidebar({
  currentView,
  currentLegacySectionId,
  todoCount,
  newsCount,
  isNewsAvailable,
  isAreasAvailable,
  risingAreaCount,
  onViewSelected,
  onLegacySectionSelected,
}: OperatorSidebarProps) {
  const menuEntries = toVisibleMenuEntries({ isNewsAvailable, isAreasAvailable }).filter(
    (entry) => entry.view !== "legacy",
  );
  const countByView: Partial<Record<OperatorView, number | null>> = {
    todo: todoCount,
    areas: risingAreaCount,
    news: newsCount,
  };

  return (
    <aside className="flex flex-col bg-inverse px-3 pt-5 pb-4 text-on-inverse md:fixed md:inset-y-0 md:left-0 md:z-40 md:w-56 md:overflow-y-auto">
      <div className="px-2.5 pb-6">
        <SeoulitLogo className="h-4.5" />
        <span className="mt-1 block text-xs text-on-inverse/65">콘텐츠 관리자</span>
      </div>
      <nav aria-label="운영자 메뉴" className="flex flex-col">
        <ul className="flex flex-col gap-0.5">
          {menuEntries.map(({ view, label }) => {
            const isCurrent = view === currentView;
            const iconName = iconNameByView[view];
            const count = countByView[view] ?? null;
            return (
              <li key={view}>
                <button
                  type="button"
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => onViewSelected(view)}
                  className={joinClassNames(
                    "flex w-full items-center gap-2.5 rounded-notice px-2.5 py-2.25 text-left text-sm whitespace-nowrap transition-colors duration-(--seoulit-duration-fast) focus-visible:outline-on-inverse",
                    isCurrent
                      ? "bg-on-inverse font-bold text-inverse"
                      : "font-semibold text-on-inverse/80 hover:bg-on-inverse/10 hover:text-on-inverse",
                  )}
                >
                  {iconName && <Icon name={iconName} />}
                  {label}
                  {count !== null && count > 0 && (
                    <MenuCount count={count} isHot={view === "todo"} isCurrent={isCurrent} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="px-2.5 pt-4.5 pb-1.5 text-[0.6875rem] font-bold text-on-inverse/55">
          기존 구역
        </p>
        <ul className="flex flex-wrap md:flex-col">
          {legacySectionLinks.map(({ sectionId, label }) => {
            const isCurrent =
              currentView === "legacy" && currentLegacySectionId === sectionId;
            return (
              <li key={sectionId}>
                <a
                  href={`${toOperatorViewSearch("legacy")}#${sectionId}`}
                  aria-current={isCurrent ? "location" : undefined}
                  onClick={(clickEvent) => {
                    clickEvent.preventDefault();
                    onLegacySectionSelected(sectionId);
                  }}
                  className={joinClassNames(
                    "block rounded-notice px-2.5 py-1.5 text-[0.8125rem] whitespace-nowrap transition-colors duration-(--seoulit-duration-fast) focus-visible:outline-on-inverse",
                    isCurrent
                      ? "bg-on-inverse font-bold text-inverse"
                      : "font-medium text-on-inverse/80 hover:bg-on-inverse/10 hover:text-on-inverse",
                  )}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto flex flex-col gap-3 px-2.5 pt-6 text-xs text-on-inverse/55">
        <p>
          서울관광재단
          <br />
          유튜브 쇼츠 속 서울과 비짓서울 비교
        </p>
        <div className="flex items-center justify-between gap-2">
          <TravelerHomeLink className="font-semibold focus-visible:outline-on-inverse text-on-inverse/80 underline-offset-4 hover:text-on-inverse hover:underline">
            장소 찾기
          </TravelerHomeLink>
          <button
            type="button"
            onClick={() => saveAdminToken(null)}
            className="h-8 rounded-control border border-on-inverse/25 px-3 font-semibold text-on-inverse transition-colors duration-(--seoulit-duration-fast) focus-visible:outline-on-inverse hover:border-on-inverse"
          >
            로그아웃
          </button>
        </div>
      </div>
    </aside>
  );
}
