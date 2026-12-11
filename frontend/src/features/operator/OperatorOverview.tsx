import type { OperatorAreas, OperatorUpdates } from "@/api/seoulitOperatorApiTypes";
import { AreasSummary } from "./areas/AreasSummary";
import { NewsSummary } from "./news/NewsSummary";
import type { OperatorView } from "./operatorNavigation";

interface OperatorOverviewProps {
  areas: OperatorAreas | null;
  updates: OperatorUpdates | null;
  onViewSelected: (view: OperatorView) => void;
}

/** 할 일 첫 화면 아래 두 블록: 왼쪽 떠오르는 지역, 오른쪽 비짓서울 새 소식 (각 값을 쓸 수 있을 때만) */
export function OperatorOverview({ areas, updates, onViewSelected }: OperatorOverviewProps) {
  const isAreasShown = areas !== null && areas.isAvailable;
  const isNewsShown = updates !== null && updates.isAvailable;
  if (!isAreasShown && !isNewsShown) {
    return null;
  }
  return (
    <div className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      {isAreasShown && <AreasSummary areas={areas} onOpenAreasRequested={() => onViewSelected("areas")} />}
      {isNewsShown && <NewsSummary updates={updates} onOpenNewsRequested={() => onViewSelected("news")} />}
    </div>
  );
}
