import type { ContentInsights, PlaceViewShare } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { formatViewCount } from "./analysisData";

// 축은 1(10의 0제곱)부터
const MINIMUM_AXIS_EXPONENT = 0;
// 이 위치(%)를 넘으면 값 글자를 점 왼쪽에 둠 (오른쪽 끝에서 잘리지 않게)
const LABEL_FLIP_PERCENT = 55;

/** 10의 거듭제곱 눈금 글자: 1, 10, 100, 1천, 1만, 10만, 100만, 1천만, 1억 */
function toAxisTickText(exponent: number): string {
  if (exponent >= 8) return `${10 ** (exponent - 8)}억`;
  if (exponent >= 4) return `${10 ** (exponent - 4)}만`;
  if (exponent === 3) return "1천";
  return String(10 ** exponent);
}

/** 값 > 로그 축 위치 (0~100%) */
function toAxisPercent(value: number, minimumExponent: number, maximumExponent: number): number {
  return ((Math.log10(Math.max(value, 1)) - minimumExponent) / (maximumExponent - minimumExponent)) * 100;
}

/** 점 1개 + 값 + "영상 N개 · 언어 M개" (오른쪽에 자리가 모자라면 점 왼쪽에 둠) */
function PlaceDot({ place, axisPercent }: { place: PlaceViewShare; axisPercent: number }) {
  const isLabelOnLeft = axisPercent > LABEL_FLIP_PERCENT;
  return (
    <span
      className={joinClassNames("absolute top-1/2 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap", isLabelOnLeft && "flex-row-reverse")}
      style={isLabelOnLeft ? { right: `${100 - axisPercent}%` } : { left: `${axisPercent}%` }}
    >
      <span className={joinClassNames("size-3 shrink-0 rounded-full", isLabelOnLeft ? "-mr-1.5" : "-ml-1.5", place.isRegistered ? "bg-border-strong" : "bg-accent")} />
      <b className="tabular-nums">{formatViewCount(place.viewShare)}</b>
      <span className="text-xs text-text-muted">영상 {place.videoCount}개 · 언어 {place.languageCount}개</span>
    </span>
  );
}

/**
 * 조회수 많은 장소: 로그 축 점그래프, 값은 장소별 몫(영상 조회수 ÷ 그 영상의 장소 수)
 * 점 옆에 값과 "영상 N개 · 언어 M개", 회색 점은 비짓서울에 등록된 곳
 */
export function TopViewedPlacesChart({ contentInsights }: { contentInsights: ContentInsights }) {
  const places = contentInsights.topViewedPlaces;
  if (places.length === 0) {
    return <p className="py-6 text-center text-sm text-text-muted">조회수를 아는 장소가 없습니다</p>;
  }
  const highestShare = Math.max(...places.map((place) => place.viewShare));
  const lowestShare = Math.min(...places.map((place) => place.viewShare));
  // 눈금은 10의 거듭제곱: 가장 작은 값 아래 눈금부터 가장 큰 값 위 눈금까지
  const minimumExponent = Math.max(Math.floor(Math.log10(Math.max(lowestShare, 1))), MINIMUM_AXIS_EXPONENT);
  const maximumExponent = Math.max(Math.ceil(Math.log10(highestShare)), minimumExponent + 1);
  const tickExponents = Array.from({ length: maximumExponent - minimumExponent + 1 }, (_, index) => minimumExponent + index);
  return (
    <div role="img" aria-label="장소별 몫 조회수 점그래프 (로그 축)" className="flex flex-col gap-1 text-sm">
      {places.map((place) => (
        <div key={place.placeKey} className="grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,10rem)_1fr]">
          <span className="truncate">{place.displayName}</span>
          <div className="relative h-7 border-b border-border">
            {tickExponents.map((exponent) => (
              <span
                key={exponent}
                aria-hidden
                className="absolute inset-y-0 border-l border-border/60"
                style={{ left: `${toAxisPercent(10 ** exponent, minimumExponent, maximumExponent)}%` }}
              />
            ))}
            <PlaceDot place={place} axisPercent={toAxisPercent(place.viewShare, minimumExponent, maximumExponent)} />
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[minmax(0,7.5rem)_1fr] gap-3 text-xs text-text-muted sm:grid-cols-[minmax(0,10rem)_1fr]">
        <span />
        <div className="relative h-4">
          {tickExponents.map((exponent, tickIndex) => (
            <span
              key={exponent}
              className={joinClassNames(
                "absolute whitespace-nowrap tabular-nums",
                // 양 끝 눈금은 안쪽으로 정렬 (칸 밖으로 잘리지 않게)
                tickIndex === 0 ? "" : tickIndex === tickExponents.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
              )}
              style={{ left: `${toAxisPercent(10 ** exponent, minimumExponent, maximumExponent)}%` }}
            >
              {toAxisTickText(exponent)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
