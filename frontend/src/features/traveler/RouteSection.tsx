"use client";

import { useMemo, useState } from "react";
import { createRoute } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { RouteResponse } from "@/api/seoulitApiTypes";
import { formatDistance, formatSeoulClockTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { InlineStatus } from "@/design/components/InlineStatus";
import { LinkButton } from "@/design/components/LinkButton";
import {
  NumberedRouteMap,
  type NumberedRoutePoint,
} from "@/design/components/NumberedRouteMap";
import { SectionHeading } from "@/design/components/SectionHeading";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toCongestionBadgeTone } from "./congestionLevels";
import { toTravelerErrorText } from "./toTravelerErrorText";

interface RouteSectionProps {
  analysisId: number;
  // 제목에서 주홍으로 강조할 영상 이름
  videoTitle: string;
  // 좌표가 있는 공식 확인 장소 2곳 이상일 때만 true
  canMakeRoute: boolean;
  // 장소 중 혼잡 예측이 하나라도 있으면 true
  hasCrowdForecast: boolean;
  // 실시간 혼잡 정보가 연동돼 있으면 true
  isLiveCrowdDataConnected: boolean;
  messages: TravelerMessages;
}

/** 코스 구역: 코스로 묶기 버튼, 순서 목록(거리·추천 시각), 번호 지도 (지도가 안 떠도 목록은 유지) */
export function RouteSection({
  analysisId,
  videoTitle,
  canMakeRoute,
  hasCrowdForecast,
  isLiveCrowdDataConnected,
  messages,
}: RouteSectionProps) {
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState<SeoulitApiError | null>(null);
  const [isMapUnavailable, setIsMapUnavailable] = useState(false);

  const onMakeRoutePressed = async () => {
    setIsLoadingRoute(true);
    setRouteError(null);
    try {
      setRoute(await createRoute(analysisId));
      setIsMapUnavailable(false);
    } catch (caughtError) {
      setRouteError(toSeoulitApiError(caughtError));
    } finally {
      setIsLoadingRoute(false);
    }
  };

  // 서버가 정한 순서 그대로 지도 점으로 변환
  const routePoints = useMemo<NumberedRoutePoint[]>(
    () =>
      (route?.stops ?? []).map((stop) => ({
        order: stop.order,
        latitude: stop.latitude,
        longitude: stop.longitude,
        label: stop.displayName,
      })),
    [route],
  );

  // 추천 시각 약속은 예측이 있을 때만 (코스를 만든 뒤에는 실제 제안 여부 기준)
  const hasVisitTimeSuggestion =
    route === null
      ? hasCrowdForecast
      : route.stops.some((stop) => stop.suggestedVisitTime !== null);
  const routeDescription = hasVisitTimeSuggestion
    ? messages.routeDescription
    : isLiveCrowdDataConnected
      ? messages.routeDescriptionWithoutForecast
      : messages.routeDescriptionWithoutLiveData;

  return (
    <Card>
      <div className="flex flex-col gap-6">
        <SectionHeading
          subject={videoTitle}
          title={messages.routeHeadingRest}
          description={
            canMakeRoute ? routeDescription : messages.routeNeedsTwoPlaces
          }
          action={
            <Button
              variant="dark"
              disabled={!canMakeRoute}
              isLoading={isLoadingRoute}
              onClick={onMakeRoutePressed}
            >
              {messages.makeRouteButton}
            </Button>
          }
        />

        {routeError !== null && (
          <InlineStatus
            tone="danger"
            action={
              <Button variant="outline" size="small" onClick={onMakeRoutePressed}>
                {messages.retryLabel}
              </Button>
            }
          >
            {toTravelerErrorText(routeError, messages)}
          </InlineStatus>
        )}

        {route !== null && (
          <div className="grid animate-rise grid-cols-1 gap-6 lg:grid-cols-[20rem_1fr]">
            <div className="flex flex-col gap-4">
              <p className="label-caps font-mono">
                {messages.formatRouteTotalDistance(
                  formatDistance(route.totalDistanceMeters),
                )}
              </p>
              <ol className="flex flex-col border-t border-text">
                {route.stops.map((stop) => (
                  <li
                    key={stop.placeMentionId}
                    className="flex gap-3 border-b border-border py-3"
                  >
                    <span
                      aria-hidden
                      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-sm font-bold text-on-accent"
                    >
                      {stop.order}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold break-words text-text">
                        {stop.displayName}
                      </p>
                      <p className="text-sm text-text-muted">
                        {stop.distanceFromPreviousMeters > 0
                          ? messages.formatDistanceFromPrevious(
                              formatDistance(stop.distanceFromPreviousMeters),
                            )
                          : messages.routeStartLabel}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        {stop.suggestedVisitTime !== null ? (
                          <span className="font-semibold text-text">
                            {messages.formatSuggestedVisitTime(
                              formatSeoulClockTime(stop.suggestedVisitTime),
                            )}
                          </span>
                        ) : (
                          <span className="text-text-muted">
                            {messages.noForecastText}
                          </span>
                        )}
                        {stop.suggestedCongestionLevel !== null && (
                          <Badge
                            tone={toCongestionBadgeTone(
                              stop.suggestedCongestionLevel,
                            )}
                          >
                            {messages.congestionLevelText[
                              stop.suggestedCongestionLevel
                            ] ?? stop.suggestedCongestionLevel}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
              {route.googleMapsDirectionsUrl && (
                <div>
                  <LinkButton
                    href={route.googleMapsDirectionsUrl}
                    isExternal
                    variant="outline"
                    size="small"
                  >
                    {messages.openRouteInGoogleMapsLabel}
                  </LinkButton>
                </div>
              )}
            </div>
            {isMapUnavailable ? (
              <InlineStatus tone="info" isMuted>
                {messages.mapUnavailableText}
              </InlineStatus>
            ) : (
              <NumberedRouteMap
                points={routePoints}
                mapLabel={messages.mapLabel}
                onMapUnavailable={() => setIsMapUnavailable(true)}
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
