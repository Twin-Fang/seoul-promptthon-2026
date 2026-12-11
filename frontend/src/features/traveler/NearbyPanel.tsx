"use client";

import { useState } from "react";
import type { NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import { fetchNearbyInfo } from "@/api/seoulitApiClient";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface NearbyPanelProps {
  latitude: number;
  longitude: number;
  messages: TravelerMessages;
}

/** 주변 보기: 누를 때 한 번 조회 > 시설, 맛집, 행사 목록 */
export function NearbyPanel({ latitude, longitude, messages }: NearbyPanelProps) {
  const [nearbyInfo, setNearbyInfo] = useState<NearbyInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function loadNearbyInfo() {
    setIsLoading(true);
    setHasFailed(false);
    try {
      setNearbyInfo(await fetchNearbyInfo(latitude, longitude, messages.uiLanguage));
    } catch {
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }

  if (nearbyInfo === null) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="small" isLoading={isLoading} onClick={loadNearbyInfo}>
          {isLoading ? messages.nearbyLoadingText : messages.nearbyButton}
        </Button>
        {hasFailed && <InlineStatus tone="warning">{messages.nearbyErrorText}</InlineStatus>}
      </div>
    );
  }

  const toPlaceLine = (place: NearbyPlace) => ({
    key: `${place.title}-${place.address}`,
    name: place.title,
    walkMinutes: place.walkMinutes,
  });
  const sections = [
    {
      title: messages.nearbyFacilitiesTitle,
      lines: nearbyInfo.facilities.map((facility) => ({
        key: `${facility.type}-${facility.name}`,
        name: `${messages.nearbyFacilityTypeText[facility.type]} · ${facility.name}`,
        walkMinutes: facility.walkMinutes,
      })),
    },
    { title: messages.nearbyRestaurantsTitle, lines: nearbyInfo.restaurants.map(toPlaceLine) },
    { title: messages.nearbyEventsTitle, lines: nearbyInfo.events.map(toPlaceLine) },
  ].filter((section) => section.lines.length > 0);

  if (sections.length === 0) {
    return <InlineStatus tone="info">{messages.nearbyEmptyText}</InlineStatus>;
  }
  return (
    <div className="flex animate-fade flex-col gap-4">
      {sections.map((section) => (
        <section key={section.title}>
          <h4 className="label-caps">{section.title}</h4>
          <ul className="mt-1.5 flex flex-col gap-1">
            {section.lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words text-text">{line.name}</span>
                {line.walkMinutes !== null && (
                  <span className="shrink-0 text-text-muted tabular-nums">
                    {messages.formatWalkMinutes(line.walkMinutes)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
