import type { OfficialPlace } from "@/api/seoulitApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface OfficialPlaceFactsProps {
  official: OfficialPlace;
  messages: TravelerMessages;
}

/** 공식 정보 표: 주소, 운영 정보, 가까운 역, 공식 외국어, 소개, 기준 시각 */
export function OfficialPlaceFacts({
  official,
  messages,
}: OfficialPlaceFactsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  // 재단 원문 그대로 표시, 비어 있으면 "공식 데이터에 없음"
  const factRows: Array<{ label: string; factText: string | null }> = [
    { label: messages.addressLabel, factText: official.address },
    { label: messages.operatingHoursLabel, factText: official.operatingHours },
    { label: resultMessages.nearestStationLabel, factText: official.subwayInfo },
  ];

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg font-semibold text-text-muted">{resultMessages.officialPanelTitle}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-base">
        {factRows.map((factRow) => (
          <div key={factRow.label} className="contents">
            <dt className="text-text-muted">{factRow.label}</dt>
            <dd
              className={
                factRow.factText
                  ? "min-w-0 font-medium break-words whitespace-pre-line text-text"
                  : "text-text-muted"
              }
            >
              {factRow.factText || messages.notProvidedText}
            </dd>
          </div>
        ))}
        <div className="contents">
          <dt className="text-text-muted">{messages.availableLanguagesLabel}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {official.availableLanguages.map((languageCode) => (
              <Badge key={languageCode} tone="outline" title={messages.toLanguageName(languageCode)}>
                {languageCode.toUpperCase()}
              </Badge>
            ))}
          </dd>
        </div>
        {official.missingLanguages.length > 0 && (
          <div className="contents">
            <dt className="text-text-muted">{messages.missingLanguagesLabel}</dt>
            <dd className="text-sm break-words text-text-muted">
              {official.missingLanguages.map((languageCode) => languageCode.toUpperCase()).join(", ")}
            </dd>
          </div>
        )}
      </dl>
      {official.summary && (
        <p className="line-clamp-3 text-sm text-text-muted">{official.summary}</p>
      )}
      {official.sourceFetchedAt && (
        <p className="text-xs text-text-muted">
          {messages.formatSourceFetchedAt(formatSeoulDateTime(official.sourceFetchedAt))}
        </p>
      )}
    </div>
  );
}
