import { useRef, type ReactNode } from "react";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { Card } from "@/design/components/Card";
import { EmptyState } from "@/design/components/EmptyState";
import { Icon } from "@/design/components/Icon";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { PlaceCard } from "./PlaceCard";
import { RouteSection } from "./RouteSection";
import { toSuspiciousSignalText } from "./toSuspiciousSignalText";
import { VideoHeader } from "./VideoHeader";
import { VideoTimelineSection, type VideoPlayback } from "./VideoTimelineSection";
import type { VideoTimelineStatus } from "./useVideoTimeline";

// 코스에 필요한 최소 장소 수 (서버도 2곳 미만이면 INVALID_INPUT)
const MINIMUM_ROUTE_PLACE_COUNT = 2;

interface AnalysisResultCardsProps {
  analysis: AnalysisResponse;
  // 캡션을 같이 보냈으면 캡션 붙여넣기 안내 생략
  hasSubmittedCaption: boolean;
  messages: TravelerMessages;
  // 영상 머리 카드의 행동 (공유, JSON 보기)
  headerActions?: ReactNode;
  // 읽기 전용(공유 페이지)이면 코스 구역 생략
  isReadOnly?: boolean;
  // 타임라인 분석 중·실패 상태 (대상이 아니면 null)
  timelineStatus?: VideoTimelineStatus | null;
}

/** 분석 결과 카드 묶음: 영상 머리(요약·경고) > 영상 타임라인 > 장소 카드 > 코스 (여행자 화면·공유 페이지 공용) */
export function AnalysisResultCards({
  analysis,
  hasSubmittedCaption,
  messages,
  headerActions,
  isReadOnly = false,
  timelineStatus = null,
}: AnalysisResultCardsProps) {
  const playbackRef = useRef<VideoPlayback>(null);
  const hasVideoTimeline = Boolean(analysis.timeline) || timelineStatus !== null;
  const videoAppearanceById = new Map(
    analysis.timeline?.places.map((place) => [place.placeMentionId, place]),
  );
  const seekVideo = (seconds: number) => playbackRef.current?.seekTo(seconds);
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
    !isReadOnly && !analysis.video.hasFullMetadata && !hasSubmittedCaption;

  return (
    <>
      <Card entranceOrder={0}>
        <div className="flex flex-col gap-5">
          <VideoHeader
            analysis={analysis}
            messages={messages}
            actions={headerActions}
          />
          {analysis.hasSuspiciousInstruction && (
            <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-text">
              <Badge tone="alert">
                <Icon name="warning" className="size-3.5" />
                {messages.suspiciousInstructionBadge}
              </Badge>
              {messages.suspiciousInstructionBody}
              {toSuspiciousSignalText(
                analysis.suspiciousInstructionSignals,
                messages,
              )}
            </p>
          )}
          {shouldShowMetadataHint && (
            <InlineStatus tone="info" isMuted>
              {messages.metadataHint}
            </InlineStatus>
          )}
        </div>
      </Card>

      {hasVideoTimeline && (
        <VideoTimelineSection
          key={analysis.shareId}
          analysis={analysis}
          status={timelineStatus}
          messages={messages}
          playbackRef={playbackRef}
        />
      )}

      {analysis.places.length === 0 ? (
        // 영상 장면을 읽는 중에는 "장소 없음"을 아직 말하지 않음
        !timelineStatus?.isPending && <Card>
          <EmptyState
            title={messages.noPlaceTitle}
            description={messages.noPlaceDescription}
          />
        </Card>
      ) : (
        <section className="flex flex-col gap-5">
          <div className="pt-6">
            <SectionHeading size="heading" title={messages.placesSectionTitle} />
          </div>
          {analysis.places.map((place, placeIndex) => (
            <PlaceCard
              key={place.placeMentionId}
              place={place}
              cardNumber={placeIndex + 1}
              retrievalMode={analysis.retrievalMode}
              messages={messages}
              videoAppearance={videoAppearanceById.get(place.placeMentionId)}
              onSeekRequested={seekVideo}
            />
          ))}
        </section>
      )}

      {!isReadOnly && analysis.places.length > 0 && (
        <RouteSection
          key={analysis.analysisId}
          analysisId={analysis.analysisId}
          canMakeRoute={placesWithCoordinatesCount >= MINIMUM_ROUTE_PLACE_COUNT}
          hasCrowdForecast={hasCrowdForecast}
          isLiveCrowdDataConnected={isLiveCrowdDataConnected}
          messages={messages}
        />
      )}
    </>
  );
}
