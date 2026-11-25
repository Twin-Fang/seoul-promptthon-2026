import type { CollectionFunnel } from "@/api/seoulitApiTypes";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { MetricCard } from "@/design/components/MetricCard";

interface CollectionFunnelRowProps {
  collectionFunnel: CollectionFunnel;
}

/** 앞 단계 대비 비율 문구: 분모를 함께 적음 (앞 단계가 0이면 생략) */
function toShareHint(count: number, previousCount: number, previousName: string) {
  return previousCount === 0
    ? undefined
    : `${previousName} ${formatCount(previousCount)}건 중 ${formatPercent(count / previousCount)}`;
}

/** 수집 영상 깔때기 (측정값): 수집 영상 > 장소가 나온 영상 > 추출 장소 > 공식 데이터와 대조, 표본 수 표기 */
export function CollectionFunnelRow({ collectionFunnel }: CollectionFunnelRowProps) {
  const {
    collectedVideoCount,
    videosWithPlaceCount,
    extractedPlaceCount,
    matchedPlaceCount,
  } = collectionFunnel;

  return (
    <div>
      <p className="label-caps mb-3">
        YouTube 수집 영상에서 장소까지 · 측정값 (표본: 이 주 수집 영상{" "}
        {formatCount(collectedVideoCount)}건)
      </p>
      {collectedVideoCount === 0 ? (
        <p className="text-sm text-text-muted">
          이 주에는 YouTube에서 수집한 영상이 없습니다
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <MetricCard label="수집 영상" value={collectedVideoCount} />
          <MetricCard
            label="장소가 나온 영상"
            value={videosWithPlaceCount}
            hint={toShareHint(videosWithPlaceCount, collectedVideoCount, "수집 영상")}
          />
          <MetricCard
            label="추출 장소"
            value={extractedPlaceCount}
            hint="서로 다른 장소 수"
          />
          <MetricCard
            label="공식 데이터와 대조"
            value={matchedPlaceCount}
            hint={toShareHint(
              matchedPlaceCount,
              extractedPlaceCount,
              "이 주 서로 다른 추출 장소",
            )}
          />
        </div>
      )}
    </div>
  );
}
