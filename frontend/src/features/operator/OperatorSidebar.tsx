import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { saveAdminToken } from "@/core/adminSessionStore";
import { Icon, type IconName } from "@/design/components/Icon";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { joinClassNames } from "@/design/joinClassNames";
import { TravelerHomeLink } from "@/features/shared/TravelerHomeLink";
import {
  operatorMenuGroups,
  operatorSettingsMenuEntry,
  type OperatorMenuEntry,
  type OperatorView,
} from "./operatorNavigation";
import type { TodoListKind } from "./todo/todoFilter";
import { todoListIconNameByKind, toVisibleTodoKinds } from "./todo/todoLabels";

// 메뉴 > 선 아이콘 (할 일 목록 메뉴는 목록 종류의 아이콘)
const iconNameByView: Record<OperatorView, IconName> = {
  trend: "trendingUp",
  todo: "checkSquare",
  areas: "mapPin",
  analysis: "barChart",
  tools: "sliders",
};

interface OperatorSidebarProps {
  currentView: OperatorView;
  currentTodoKind: TodoListKind;
  // 할 일 목록별 건수 (불러오기 전이면 null)
  todos: OperatorTodos | null;
  // 뜨는 지역에서 급상승 지역 수 (불러오기 전이면 null)
  risingAreaCount: number | null;
  onViewSelected: (view: OperatorView) => void;
  onTodoListSelected: (kind: TodoListKind) => void;
}

interface MenuButtonProps {
  entry: OperatorMenuEntry;
  isCurrent: boolean;
  // 오른쪽 건수 (없거나 0이면 숨김)
  count: number | null;
  onSelected: () => void;
}

/** 메뉴 한 줄: 아이콘 + 이름 + 건수 알약 (바로 할 일인 새로 만들기만 주홍, 나머지는 회색) */
function MenuButton({ entry, isCurrent, count, onSelected }: MenuButtonProps) {
  const isHot = entry.todoKind === "newContent";
  return (
    <button
      type="button"
      aria-current={isCurrent ? "page" : undefined}
      onClick={onSelected}
      className={joinClassNames(
        "flex w-full items-center gap-2.5 rounded-notice px-2.5 py-2.25 text-left text-sm whitespace-nowrap transition-colors duration-(--seoulit-duration-fast) focus-visible:outline-on-inverse",
        isCurrent
          ? "bg-on-inverse font-bold text-inverse"
          : "font-semibold text-on-inverse/80 hover:bg-on-inverse/10 hover:text-on-inverse",
      )}
    >
      <Icon name={entry.todoKind === undefined ? iconNameByView[entry.view] : todoListIconNameByKind[entry.todoKind]} />
      {entry.label}
      {count !== null && count > 0 && (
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
      )}
    </button>
  );
}

/** 운영자 사이드바: 화면 높이 전체의 잉크 면 (로고, 묶음별 메뉴, 아래 관리 설정·재단 이름·장소 찾기·로그아웃), 좁은 화면에서는 위에 한 덩어리 */
export function OperatorSidebar({
  currentView,
  currentTodoKind,
  todos,
  risingAreaCount,
  onViewSelected,
  onTodoListSelected,
}: OperatorSidebarProps) {
  // 비짓서울 비교를 못 쓰면 화면과 같이 장소 확인만 남김
  const visibleTodoKinds = toVisibleTodoKinds(todos?.isVisitSeoulCheckAvailable ?? true);

  const renderMenuButton = (entry: OperatorMenuEntry) => {
    const { view, todoKind } = entry;
    if (todoKind !== undefined) {
      return (
        <MenuButton
          entry={entry}
          isCurrent={currentView === view && (currentTodoKind === todoKind || visibleTodoKinds.length === 1)}
          count={todos === null ? null : todos[todoKind].length}
          onSelected={() => onTodoListSelected(todoKind)}
        />
      );
    }
    return (
      <MenuButton
        entry={entry}
        isCurrent={currentView === view}
        count={view === "areas" ? risingAreaCount : null}
        onSelected={() => onViewSelected(view)}
      />
    );
  };

  return (
    <aside className="flex flex-col bg-inverse px-3 pt-5 pb-4 text-on-inverse md:fixed md:inset-y-0 md:left-0 md:z-40 md:w-56 md:overflow-y-auto">
      <div className="px-2.5 pb-6">
        <SeoulitLogo className="h-4.5" />
        <span className="mt-1 block text-xs text-on-inverse/65">콘텐츠 관리자</span>
      </div>
      <nav aria-label="운영자 메뉴" className="flex flex-1 flex-col gap-5">
        {operatorMenuGroups.map(({ title, entries }) => (
          <div key={title ?? "first"}>
            {title !== null && (
              <h2 className="px-2.5 pb-1.5 text-xs font-semibold text-on-inverse/55">{title}</h2>
            )}
            <ul className="grid grid-cols-2 gap-0.5 md:grid-cols-1">
              {entries
                .filter(({ todoKind }) => todoKind === undefined || visibleTodoKinds.includes(todoKind))
                .map((entry) => (
                  <li key={entry.label}>{renderMenuButton(entry)}</li>
                ))}
            </ul>
          </div>
        ))}
        <div className="mt-auto border-t border-on-inverse/15 pt-3">
          {renderMenuButton(operatorSettingsMenuEntry)}
        </div>
      </nav>
      <div className="flex flex-col gap-3 px-2.5 pt-4 text-xs text-on-inverse/55">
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
