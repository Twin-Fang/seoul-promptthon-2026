import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { Band } from "@/design/components/Band";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface ResultSummaryBandProps {
  analysis: AnalysisResponse;
  messages: TravelerMessages;
}

/** 결과 요약 띠: 찾은 장소 수 · 걸린 시간 · 공식 확인 수 · 데이터에 없는 수 한 문장 (받은 값을 세기만 함) */
export function ResultSummaryBand({ analysis, messages }: ResultSummaryBandProps) {
  const verifiedPlaceCount = analysis.places.filter(
    (place) => place.matchStatus === "MATCHED" && place.official !== null,
  ).length;
  return (
    <div className="animate-fade">
      <Band
        size="line"
        title={messages.formatResultSummary(
          analysis.places.length,
          formatDuration(analysis.elapsedMilliseconds),
          verifiedPlaceCount,
          analysis.places.length - verifiedPlaceCount,
        )}
      />
    </div>
  );
}
