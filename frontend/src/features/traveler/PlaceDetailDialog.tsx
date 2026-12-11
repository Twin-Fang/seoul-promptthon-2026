"use client";

import { OpeningHoursText } from "./OpeningHoursText";
import { useEffect, useState } from "react";
import { fetchNearbyDetail } from "@/api/seoulitApiClient";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import type { NearbyDetail, NearbyPlace } from "@/api/seoulitApiTypes";
import { Modal } from "@/design/components/Modal";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { RawDataList } from "./RawDataList";
import { SourceTag } from "./SourceTag";
import { toAccessibilityText } from "./toAccessibilityText";
import type { ResultCard } from "./toResultCards";

interface PlaceDetailDialogProps {
  card: ResultCard;
  place: NearbyPlace;
  isOpen: boolean;
  messages: TravelerMessages;
  onCloseRequested: () => void;
}

const actionClassName = "flex-1 rounded-button px-5 py-3 text-center text-sm font-semibold";

/** 주변 장소 상세 창: 사진 > 출처·분류 > 소개 > 값 목록 > 홈페이지·지도 (임시 시안) */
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

  const subwayText = detail?.subway
    .map((station) => `${station.name} (${station.lines.join(", ")}) ${messages.formatWalkMinutes(station.walkMinutes)}`)
    .join("\n");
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
    { label: labels.subway, text: subwayText },
    { label: labels.accessibility, text: accessibilityText },
  ].filter((row) => row.text);

  return (
    <Modal
      isOpen={isOpen}
      title={card.title}
      closeLabel={labels.close}
      onCloseRequested={onCloseRequested}
      footer={
        <div className="flex w-full gap-2">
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
      <div className="flex flex-col gap-4">
        {card.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
          <img src={card.imageUrl} alt="" referrerPolicy="no-referrer" className="max-h-80 w-full rounded-field bg-surface-muted object-contain" />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-text">{card.label}</span>
          <SourceTag source={place.source} messages={messages} />
        </div>
        {summary && <p className="text-sm break-words whitespace-pre-line text-text">{summary}</p>}
        <dl className="flex flex-col divide-y divide-border">
          {rows.map((row) => (
            <div key={row.label} className="flex gap-4 py-2.5 text-sm">
              <dt className="w-20 shrink-0 text-text-muted">{row.label}</dt>
              <dd className="min-w-0 break-words whitespace-pre-line text-text">{row.text}</dd>
            </div>
          ))}
        </dl>
        {/* 목록 응답과 상세 응답 원본 */}
        <RawDataList data={{ list: place.raw ?? place, detail: detail?.raw ?? detail }} messages={messages} />
      </div>
    </Modal>
  );
}
