import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { EmptyState } from "@/design/components/EmptyState";
import { Badge } from "@/design/components/Badge";
import { InlineStatus } from "@/design/components/InlineStatus";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { PipelineStepsPanel } from "./PipelineStepsPanel";
import { PlaceCard } from "./PlaceCard";
import { RouteSection } from "./RouteSection";
import { VideoHeader } from "./VideoHeader";

// 코스에 필요한 최소 장소 수 (서버도 2곳 미만이면 INVALID_INPUT)
const MINIMUM_ROUTE_PLACE_COUNT = 2;

interface AnalysisResultProps {
  analysis: AnalysisResponse;
  // 캡션을 같이 보냈으면 캡션 붙여넣기 안내 생략
  hasSubmittedCaption: boolean;
  messages: TravelerMessages;
}

/** 분석 결과: 영상 머리 > 경고 띠 > 장소 카드 > 코스 > 처리 과정 */
export function AnalysisResult({
  analysis,
  hasSubmittedCaption,
  messages,
}: AnalysisResultProps) {
  const placesWithCoordinatesCount = analysis.places.filter(
    (place) =>
      place.matchStatus === "MATCHED" &&
      place.official !== null &&
      place.official.latitude !== null &&
      place.official.longitude !== null,
  ).length;
  const hasCrowdForecast = analysis.places.some(
    (place) => (place.realtime?.forecasts.length ?? 0) > 0,
  );
  const isLiveCrowdDataConnected = !analysis.places.some(
    (place) => place.realtimeUnavailableReason === "KEY_NOT_CONFIGURED",
  );
  const shouldShowMetadataHint =
    !analysis.video.hasFullMetadata && !hasSubmittedCaption;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <VideoHeader analysis={analysis} messages={messages} />
        {analysis.hasSuspiciousInstruction && (
          <p role="alert" className="text-sm text-text">
            <Badge tone="warning">⚠ {messages.suspiciousInstructionBadge}</Badge>{" "}
            {messages.suspiciousInstructionBody}
          </p>
        )}
        {shouldShowMetadataHint && (
          <InlineStatus tone="info" isMuted>
            {messages.metadataHint}
          </InlineStatus>
        )}
      </div>

      {analysis.places.length === 0 ? (
        <EmptyState
          title={messages.noPlaceTitle}
          description={messages.noPlaceDescription}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {analysis.places.map((place, placeIndex) => (
            <PlaceCard
              key={place.placeMentionId}
              place={place}
              cardNumber={placeIndex + 1}
              messages={messages}
            />
          ))}
        </div>
      )}

      {analysis.places.length > 0 && (
        <RouteSection
          key={analysis.analysisId}
          analysisId={analysis.analysisId}
          canMakeRoute={placesWithCoordinatesCount >= MINIMUM_ROUTE_PLACE_COUNT}
          hasCrowdForecast={hasCrowdForecast}
          isLiveCrowdDataConnected={isLiveCrowdDataConnected}
          messages={messages}
        />
      )}

      <PipelineStepsPanel
        pipelineSteps={analysis.pipelineSteps}
        elapsedMilliseconds={analysis.elapsedMilliseconds}
        messages={messages}
      />
    </div>
  );
}
