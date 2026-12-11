import type { NearbyBasicPlace, NearbyDetail } from "@/api/seoulitApiTypes";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { OpeningHoursText } from "@/features/traveler/OpeningHoursText";
import { SubwayStationLines } from "@/features/traveler/SubwayStationLines";
import { toAccessibilityEntries } from "@/features/traveler/toAccessibilityText";

interface PlaceFactListProps {
  place: NearbyBasicPlace;
  detail: NearbyDetail;
  messages: TravelerMessages;
}

/** 편의시설: "이름 값" 두 칸 정렬 (여러 줄이어도 이름 칸이 한 줄로 맞음) */
function AccessibilityRows({ entries }: { entries: ReturnType<typeof toAccessibilityEntries> }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base leading-snug">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className="text-text-subtitle">{entry.label}</dt>
          <dd className="min-w-0 break-words whitespace-pre-line text-text">{entry.text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 회색 정보 상자: 주소, 운영시간, 쉬는 날, 요금, 기간, 열리는 곳, 이용 대상, 예약, 전화, 지하철, 편의시설 (값 없는 줄은 숨김, 모두 없으면 상자 없음) */
export function PlaceFactList({ place, detail, messages }: PlaceFactListProps) {
  const labels = getResultMessages(messages.uiLanguage).detailLabels;
  const periodText = place.startsOn === place.endsOn ? place.startsOn : [place.startsOn, place.endsOn].filter(Boolean).join(" ~ ");
  const accessibilityEntries = toAccessibilityEntries(detail.accessibility, labels);
  const rows = [
    { label: labels.address, content: place.address },
    { label: labels.hours, content: place.openingHours && <OpeningHoursText openingHoursText={place.openingHours} /> },
    { label: labels.closedDays, content: detail.closedDays },
    { label: labels.price, content: place.priceText ?? (place.isFree ? labels.free : null) },
    { label: labels.period, content: periodText },
    { label: labels.venue, content: place.venue },
    { label: labels.audience, content: detail.audience },
    { label: labels.reservation, content: detail.reservationStatus },
    { label: labels.phone, content: detail.phone },
    { label: labels.subway, content: detail.subway.length > 0 && <SubwayStationLines stations={detail.subway} messages={messages} /> },
    { label: labels.accessibility, content: accessibilityEntries.length > 0 && <AccessibilityRows entries={accessibilityEntries} /> },
  ].filter((row) => row.content);

  if (rows.length === 0) {
    return null;
  }
  return (
    <section className="rounded-field bg-surface-muted p-6">
      <dl className="grid grid-cols-[minmax(4.875rem,auto)_1fr] gap-x-6 gap-y-5 text-lg leading-snug font-medium">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="tracking-heading text-text-subtitle">{row.label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-line text-text">{row.content}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
