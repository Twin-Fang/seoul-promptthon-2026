"use client";

import { toPlaceDotClassName } from "./toPlaceSource";
import { PlaceCardPhoto } from "@/features/shared/PlaceCardPhoto";
import { OpeningHoursText } from "./OpeningHoursText";
import { useEffect, useState } from "react";
import { fetchNearbyDetail } from "@/api/seoulitApiClient";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import type { NearbyDetail, NearbyPlace } from "@/api/seoulitApiTypes";
import { Modal } from "@/design/components/Modal";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { Icon } from "@/design/components/Icon";
import { SaveButton } from "@/features/shared/SaveButton";
import { SourceTag } from "./SourceTag";
import { SubwayStationLines } from "./SubwayStationLines";
import { toSavedPlaceCategory } from "./toSavedPlaceCategory";
import { toAccessibilityText } from "./toAccessibilityText";
import type { ResultCard } from "./toResultCards";

interface PlaceDetailDialogProps {
  card: ResultCard;
  place: NearbyPlace;
  isOpen: boolean;
  messages: TravelerMessages;
  onCloseRequested: () => void;
}

// 하단 고정 버튼 (높이 64, 알약)
const actionClassName = "flex h-16 flex-1 items-center justify-center rounded-full px-5 text-center text-lg font-semibold";

/** 주변 장소 상세 창 (Figma 254:5153): 사진·닫기 > 이름·칩·하트 > 소개 > 값 목록, 아래 고정 홈페이지·지도 */
export function PlaceDetailDialog({ card, place, isOpen, messages, onCloseRequested }: PlaceDetailDialogProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const labels = resultMessages.detailLabels;
  const [detail, setDetail] = useState<NearbyDetail | null>(null);
  // 열 때 한 번만 추가 조회 (실패하면 목록 값만 표시)
  useEffect(() => {
    if (!isOpen || !place.id || detail !== null) {
      return;
    }
    let isCancelled = false;
    fetchNearbyDetail(place.id, messages.uiLanguage)
      .then((response) => {
        if (!isCancelled) {
          setDetail(response);
        }
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [isOpen, place.id, detail, messages.uiLanguage]);

  const subwayContent = detail && detail.subway.length > 0 && <SubwayStationLines stations={detail.subway} messages={messages} />;
  const accessibilityText = toAccessibilityText(detail?.accessibility, labels);
  const summary = detail?.summary ?? place.summary;
  const homepageUrl = toSafeExternalUrl(place.homepage ?? null);
  const periodText = place.startsOn === place.endsOn ? place.startsOn : [place.startsOn, place.endsOn].join(" ~ ");
  const rows = [
    { label: labels.period, text: place.startsOn ? periodText : null },
    { label: labels.venue, text: place.venue },
    { label: labels.address, text: place.address },
    { label: labels.walk, text: place.walkMinutes === null ? null : messages.formatWalkMinutes(place.walkMinutes) },
    { label: labels.price, text: place.priceText ?? (place.isFree ? labels.free : null) },
    { label: labels.hours, text: place.openingHours && <OpeningHoursText openingHoursText={place.openingHours} /> },
    { label: labels.closedDays, text: detail?.closedDays },
    { label: labels.audience, text: detail?.audience },
    { label: labels.reservation, text: detail?.reservationStatus },
    { label: labels.phone, text: detail?.phone },
    { label: labels.subway, text: subwayContent },
    { label: labels.accessibility, text: accessibilityText },
  ].filter((row) => row.text);

  return (
    <Modal
      isOpen={isOpen}
      title={card.title}
      size="place"
      closeLabel={labels.close}
      onCloseRequested={onCloseRequested}
      footer={
        <div className="flex w-full gap-4">
          {homepageUrl !== null && (
            <a href={homepageUrl} target="_blank" rel="noopener noreferrer" className={`${actionClassName} bg-accent text-on-accent`}>
              {labels.homepage}
            </a>
          )}
          <a
            href={toMapSearchUrl(card.title, messages.uiLanguage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${actionClassName} bg-surface-muted text-text`}
          >
            {resultMessages.viewOnMapLabel}
          </a>
        </div>
      }
    >
      {/* 아래 고정 버튼에 가리지 않도록 아래 여백 */}
      <div className="flex flex-col pb-28">
        <div className="relative mx-6">
          {card.imageUrl && (
            // 사진이 안 열리면 카드와 같은 색 판 + 아이콘
            <PlaceCardPhoto
              imageUrl={card.imageUrl}
              iconName={card.iconName}
              fallbackClassName={toPlaceDotClassName(0)}
              chipText={null}
              className="h-74 w-full rounded-card"
            >
              {null}
            </PlaceCardPhoto>
          )}
          <button
            type="button"
            aria-label={labels.close}
            title={labels.close}
            onClick={onCloseRequested}
            className="absolute top-6 right-6 flex size-8 cursor-pointer items-center justify-center rounded-full bg-surface text-text-muted shadow-float transition-colors hover:text-text"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-5 px-10 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-3">
              <h2 className="font-display text-subtitle font-semibold break-words text-text">{card.title}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-6 items-center rounded-full bg-surface-strong px-3 text-xs font-medium text-text">{card.label}</span>
                <SourceTag source={place.source} messages={messages} appearance="plainOutlined" />
              </div>
            </div>
            <SaveButton
              placeName={card.title}
              placeId={place.id}
              category={toSavedPlaceCategory(card.iconName)}
              label={resultMessages.savePlaceLabel}
              details={{
                label: card.label,
                labelLanguage: messages.uiLanguage,
                imageUrl: card.imageUrl ?? null,
                source: place.source ?? null,
                placeMentionId: null,
                placeOriginKind: "NEARBY",
              }}
              className="shrink-0"
            />
          </div>
          {summary && <p className="text-base break-words whitespace-pre-line text-text">{summary}</p>}
          <dl className="flex flex-col gap-3">
            {rows.map((row) => (
              <div key={row.label} className="flex gap-0 text-lg">
                <dt className="w-25.5 shrink-0 text-base text-text-muted">{row.label}</dt>
                <dd className="min-w-0 break-words whitespace-pre-line text-text">{row.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Modal>
  );
}
