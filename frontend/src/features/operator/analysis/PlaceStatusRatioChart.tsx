import type { PlaceStatusCode, RatioSlice } from "@/api/seoulitOperatorApiTypes";
import { DonutChart } from "@/design/components/DonutChart";

// 상태 > 이름·색 (색은 할 일 목록과 같은 계열: 정상 초록, 번역 보라, 미등록 주홍, 검증 주황)
const appearanceByStatus: Record<PlaceStatusCode, { label: string; strokeClassName: string; backgroundClassName: string }> = {
  CONFIRMED: { label: "비짓서울 정상", strokeClassName: "stroke-verified", backgroundClassName: "bg-verified" },
  NEEDS_TRANSLATION: { label: "번역 필요", strokeClassName: "stroke-tag-purple", backgroundClassName: "bg-tag-purple" },
  NOT_REGISTERED: { label: "비짓서울 미등록", strokeClassName: "stroke-accent", backgroundClassName: "bg-accent" },
  NEEDS_VERIFICATION: { label: "장소 확인 필요", strokeClassName: "stroke-caution", backgroundClassName: "bg-caution" },
};

/** 장소 상태 비율: 비짓서울 조회를 마친 장소만 (조회 못 한 곳은 뺌) */
export function PlaceStatusRatioChart({ placeStatusRatios }: { placeStatusRatios: RatioSlice[] }) {
  const totalPlaceCount = placeStatusRatios.reduce((sum, slice) => sum + slice.count, 0);
  return (
    <DonutChart
      chartLabel="장소 상태 비율"
      centerValueText={String(totalPlaceCount)}
      centerLabel="장소"
      slices={placeStatusRatios
        .filter((slice) => slice.code in appearanceByStatus)
        .map((slice) => ({
          sliceKey: slice.code,
          count: slice.count,
          ratio: slice.ratio,
          ...appearanceByStatus[slice.code as PlaceStatusCode],
        }))}
    />
  );
}
