"use client";

import { useState } from "react";
import { fetchPlaceShorts } from "@/api/seoulitApiClient";
import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { PlaceShort } from "@/api/seoulitPlaceShortsApiTypes";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { formatAppearanceTime, toPlaceShortsKey, toYouTubeThumbnailUrl } from "./toPlaceShortsRequest";
import { useCachedRequest } from "./usePlaceInfo";

interface PlaceShortsSectionProps {
  place: AnalyzedPlace;
  currentVideoId: string | null;
  messages: TravelerMessages;
}

/** 이 장소가 나온 다른 쇼츠: 카드를 누르면 유튜브의 등장 시점으로 이동 (실제 데이터가 없으면 구역 자체를 숨김) */
export function PlaceShortsSection({ place, currentVideoId, messages }: PlaceShortsSectionProps) {
  const placeKey = toPlaceShortsKey(place);
  const { result: placeShorts } = useCachedRequest(
    placeKey && `shorts:${placeKey}:${currentVideoId ?? ""}`,
    () => fetchPlaceShorts(placeKey as string, currentVideoId),
  );
  if (!placeShorts || placeShorts.length === 0) {
    return null;
  }
  const resultMessages = getResultMessages(messages.uiLanguage);
  return (
    <section className="flex animate-rise flex-col gap-12">
      <div className="flex flex-wrap items-center gap-4">
        <h2 className="font-display text-feature font-bold! tracking-heading break-keep text-text lg:text-section">
          {resultMessages.otherShortsTitle}
        </h2>
        <span className="font-display text-feature font-bold! tracking-heading text-brand lg:text-section">{placeShorts.length}</span>
      </div>
      <HorizontalScroller previousLabel={resultMessages.previousPlacesLabel} nextLabel={resultMessages.nextPlacesLabel}>
        {placeShorts.map((placeShort) => (
          <PlaceShortCard key={placeShort.videoId} placeShort={placeShort} messages={messages} />
        ))}
      </HorizontalScroller>
    </section>
  );
}

function PlaceShortCard({ placeShort, messages }: { placeShort: PlaceShort; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const [isThumbnailFailed, setIsThumbnailFailed] = useState(false);
  const channelAndViews = [
    placeShort.channelTitle,
    placeShort.viewCount !== null ? resultMessages.formatViewCount(placeShort.viewCount) : null,
  ].filter(Boolean).join(" · ");
  return (
    <li className="w-72 shrink-0 snap-start lg:w-[calc((100%-4.5rem)/3.8)]">
      <a
        href={placeShort.videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-full flex-col overflow-hidden rounded-field bg-surface-muted"
      >
        <div className="relative aspect-[3/2] bg-surface">
          {!isThumbnailFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- 유튜브 썸네일은 원본 주소 그대로 표시
            <img
              src={toYouTubeThumbnailUrl(placeShort.videoId)}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setIsThumbnailFailed(true)}
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-sm font-semibold text-text">
            <Icon name="video" className="size-4 text-brand" />
            {resultMessages.formatShortStartLabel(formatAppearanceTime(placeShort.appearanceSeconds))}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          {placeShort.title && <p className="line-clamp-2 font-display text-lead font-semibold break-words text-text">{placeShort.title}</p>}
          {channelAndViews && <p className="text-sm break-words text-text-muted">{channelAndViews}</p>}
        </div>
      </a>
    </li>
  );
}
