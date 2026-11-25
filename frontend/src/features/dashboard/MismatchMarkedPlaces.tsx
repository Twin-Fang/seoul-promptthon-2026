import type { MismatchMarkedPlace } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";

interface MismatchMarkedPlacesProps {
  mismatchMarkedPlaces: MismatchMarkedPlace[];
  onPlaceSelected: (place: MismatchMarkedPlace) => void;
}

/** 오매칭으로 제외한 곳: 근거가 모두 오매칭 표시되어 순위에서 빠진 곳, 눌러서 근거 확인·해제 */
export function MismatchMarkedPlaces({
  mismatchMarkedPlaces,
  onPlaceSelected,
}: MismatchMarkedPlacesProps) {
  if (mismatchMarkedPlaces.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-display text-lg font-semibold text-text">
        오매칭으로 제외한 곳 {mismatchMarkedPlaces.length}곳
      </h3>
      <p className="text-xs text-text-muted">
        근거 영상이 모두 오매칭으로 표시되어 순위에서 빠졌습니다. 잘못
        표시했다면 근거를 열어 해제할 수 있습니다.
      </p>
      <ul className="flex flex-col border-t border-text">
        {mismatchMarkedPlaces.map((place) => (
          <li
            key={place.placeKey}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-2.5"
          >
            <span className="min-w-0 text-sm font-semibold break-words text-text">
              {place.displayName}
              <span className="ml-2 text-xs font-medium text-text-muted tabular-nums">
                제외한 영상 {place.evidenceVideos.length}건
              </span>
            </span>
            <Button
              variant="outline"
              size="small"
              onClick={() => onPlaceSelected(place)}
            >
              근거 보기 · 해제
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
