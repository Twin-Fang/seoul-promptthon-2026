import type { LocatedPlace } from "@/api/seoulitApiTypes";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface LocatedPlaceFactsProps {
  locatedPlace: LocatedPlace;
  messages: TravelerMessages;
}

/** 위치만 확인한 가게: 이름·업종, 주소, 전화 */
export function LocatedPlaceFacts({ locatedPlace, messages }: LocatedPlaceFactsProps) {
  const facts = [
    { label: messages.addressLabel, value: locatedPlace.address },
    { label: messages.phoneLabel, value: locatedPlace.phone },
    { label: getPlaceFactMessages(messages.uiLanguage).licensedOnLabel, value: locatedPlace.licensedOn },
  ].filter((fact) => fact.value);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-base font-semibold text-text">
        {locatedPlace.name}
        {locatedPlace.businessType && (
          <span className="ml-2 text-sm font-normal text-text-muted">
            {locatedPlace.businessType}
          </span>
        )}
      </p>
      <dl className="flex flex-col gap-1">
        {facts.map((fact) => (
          <div key={fact.label} className="flex gap-2 text-sm">
            <dt className="shrink-0 text-text-muted">{fact.label}</dt>
            <dd className="min-w-0 break-words text-text">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-text-muted">{messages.locatedBody}</p>
    </div>
  );
}
