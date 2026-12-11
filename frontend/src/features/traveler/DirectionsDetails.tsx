import type { Transit } from "@/api/seoulitLiveInfoApiTypes";
import { formatDistance } from "@/core/seoulitFormatters";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

/** 실시간 교통: 지하철 도착, 버스 도착, 주차장, 따릉이 (있는 목록만) */
export function DirectionsDetails({ transit, messages }: { transit: Transit; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const groups = [
    {
      title: resultMessages.subwayArrivalTitle,
      lines: (transit.subwayArrivals ?? []).map((arrival) => ({
        name: [arrival.station, arrival.line, arrival.direction].filter(Boolean).join(" · "),
        valueText: arrival.message,
      })),
    },
    {
      title: resultMessages.busArrivalTitle,
      lines: (transit.busStops ?? []).flatMap((stop) =>
        stop.arrivals.map((arrival) => ({
          name: `${arrival.route} · ${stop.name} (${formatDistance(stop.distanceMeters)})`,
          valueText: arrival.firstArrival,
        })),
      ),
    },
    {
      title: resultMessages.parkingTitle,
      lines: (transit.parkingLots ?? []).map((lot) => ({
        name: lot.name,
        valueText:
          lot.parkedCount !== null && lot.capacity !== null
            ? resultMessages.formatParked(lot.parkedCount, lot.capacity)
            : null,
      })),
    },
    {
      title: resultMessages.bikeTitle,
      lines: (transit.bikeStations ?? []).map((station) => ({
        name: `${station.name} (${formatDistance(station.distanceMeters)})`,
        valueText: station.availableBikes === null ? null : resultMessages.formatBikes(station.availableBikes),
      })),
    },
  ].filter((group) => group.lines.length > 0);

  return (
    <>
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-text-muted">{group.title}</h4>
          <ul className="flex flex-col gap-1.5">
            {group.lines.map((line, lineIndex) => (
              <li key={`${line.name}-${lineIndex}`} className="flex justify-between gap-3 text-base">
                <span className="min-w-0 break-words text-text">{line.name}</span>
                <span className="shrink-0 text-right text-text-muted">{line.valueText}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
