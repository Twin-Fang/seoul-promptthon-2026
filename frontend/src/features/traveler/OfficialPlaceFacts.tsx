import type { OfficialPlace } from "@/api/seoulitApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface OfficialPlaceFactsProps {
  official: OfficialPlace;
  messages: TravelerMessages;
}

/** 공식 정보 칸: 주소·운영시간·지하철, 있는 언어판과 없는 언어판, 기준 시각 */
export function OfficialPlaceFacts({
  official,
  messages,
}: OfficialPlaceFactsProps) {
  // 재단 원문 그대로 표시, 비어 있으면 "공식 데이터에 없음"
  const factRows: Array<{ label: string; factText: string | null }> = [
    { label: messages.addressLabel, factText: official.address },
    { label: messages.operatingHoursLabel, factText: official.operatingHours },
    { label: messages.subwayLabel, factText: official.subwayInfo },
  ];

  return (
    <div className="flex flex-col gap-4">
      {official.summary && (
        <p className="line-clamp-3 text-sm text-text-muted">
          {official.summary}
        </p>
      )}

      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        {factRows.map((factRow) => (
          <div key={factRow.label} className="contents">
            <dt className="font-semibold text-text-muted">{factRow.label}</dt>
            <dd
              className={
                factRow.factText
                  ? "whitespace-pre-line text-text"
                  : "text-text-subtle italic"
              }
            >
              {factRow.factText || messages.notProvidedText}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-text-muted">
            {messages.availableLanguagesLabel}
          </span>
          {official.availableLanguages.map((languageCode) => (
            <Badge
              key={languageCode}
              tone="success"
              title={messages.toLanguageName(languageCode)}
            >
              {languageCode}
            </Badge>
          ))}
        </div>
        {official.missingLanguages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-text-muted">
              {messages.missingLanguagesLabel}
            </span>
            {official.missingLanguages.map((languageCode) => (
              <Badge
                key={languageCode}
                tone="outline"
                title={messages.toLanguageName(languageCode)}
              >
                {languageCode}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {official.sourceFetchedAt && (
        <p className="text-xs text-text-subtle">
          {messages.formatSourceFetchedAt(
            formatSeoulDateTime(official.sourceFetchedAt),
          )}
        </p>
      )}
    </div>
  );
}
