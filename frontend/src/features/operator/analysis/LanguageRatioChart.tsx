import type { RatioSlice } from "@/api/seoulitOperatorApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { toLanguageColor } from "@/core/languageColors";
import { DonutChart } from "@/design/components/DonutChart";

// 많은 5개 언어 밖의 언어와 언어 미상을 묶은 조각 (서버 코드)
const OTHER_LANGUAGE_CODE = "other";

/** 영상 언어 비율: 최근 3개월 영상(같은 영상은 한 번만), 언어마다 고정 색 */
export function LanguageRatioChart({ languageRatios }: { languageRatios: RatioSlice[] }) {
  const totalVideoCount = languageRatios.reduce((sum, slice) => sum + slice.count, 0);
  return (
    <DonutChart
      chartLabel="영상 언어 비율"
      centerValueText={String(totalVideoCount)}
      centerLabel="영상"
      slices={languageRatios.map((slice) => {
        const color = toLanguageColor(slice.code);
        return {
          sliceKey: slice.code,
          label: slice.code === OTHER_LANGUAGE_CODE ? "기타·언어 미상" : toKoreanLanguageName(slice.code),
          count: slice.count,
          ratio: slice.ratio,
          strokeClassName: color.strokeClassName,
          backgroundClassName: color.backgroundClassName,
        };
      })}
    />
  );
}
