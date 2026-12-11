import type { OfficialPlace } from "@/api/seoulitApiTypes";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toAccessibilityText } from "./toAccessibilityText";

interface OfficialPlaceFactsProps {
  official: OfficialPlace;
  // 재단 공식 정보의 지하철 안내 (출구 포함)
  foundationSubwayInfo?: string | null;
  messages: TravelerMessages;
}

/** 공식 정보 표: 사진, 주소, 운영 정보, 가까운 역, 추가 값, 공식 외국어 */
export function OfficialPlaceFacts({
  official,
  foundationSubwayInfo,
  messages,
}: OfficialPlaceFactsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const factMessages = getPlaceFactMessages(messages.uiLanguage);
  const labels = resultMessages.detailLabels;
  const { extras } = official;
  // 재단 원문 그대로 표시, 비어 있으면 "공식 데이터에 없음"
  const baseRows: Array<{ label: string; factText: string | null | undefined }> = [
    { label: messages.addressLabel, factText: official.address },
    { label: resultMessages.operatingInfoLabel, factText: official.operatingHours },
    {
      label: resultMessages.nearestStationLabel,
      factText: [foundationSubwayInfo, official.subwayInfo].filter(Boolean).join("\n"),
    },
  ];
  // 추가 값은 있는 것만
  const extraRows = [
    { label: factMessages.descriptionLabel, factText: official.summary },
    { label: labels.closedDays, factText: extras?.closedDays },
    { label: labels.phone, factText: extras?.phone },
    { label: labels.price, factText: extras?.priceText ?? (extras?.isFree ? labels.free : null) },
    { label: labels.period, factText: [extras?.startsOn, extras?.endsOn].filter(Boolean).join(" ~ ") },
    { label: labels.venue, factText: extras?.venue },
    { label: labels.audience, factText: extras?.audience },
    { label: labels.reservation, factText: extras?.reservationStatus },
    { label: labels.accessibility, factText: toAccessibilityText(extras?.accessibility, labels) },
    {
      label: factMessages.localNamesLabel,
      factText: extras?.titles.map((title) => `${title.language.toUpperCase()} ${title.title}`).join("\n"),
    },
  ].filter((row) => row.factText);
  const homepageUrl = toSafeExternalUrl(extras?.homepage ?? null);

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg font-semibold text-text-muted">{resultMessages.officialPanelTitle}</h3>
      {extras?.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
        <img src={extras.imageUrl} alt="" referrerPolicy="no-referrer" className="max-h-64 w-full rounded-field object-cover" />
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-base">
        {[...baseRows, ...extraRows].map((factRow) => (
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
        {homepageUrl && (
          <div className="contents">
            <dt className="text-text-muted">{messages.homepageLabel}</dt>
            <dd className="min-w-0 break-all">
              <ExternalLink externalUrl={homepageUrl}>{homepageUrl}</ExternalLink>
            </dd>
          </div>
        )}
        <div className="contents">
          <dt className="text-text-muted">{resultMessages.officialLanguagesLabel}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {official.availableLanguages.map((languageCode) => (
              <Badge key={languageCode} tone="outline" title={messages.toLanguageName(languageCode)}>
                {languageCode.toUpperCase()}
              </Badge>
            ))}
          </dd>
        </div>
      </dl>
    </div>
  );
}
